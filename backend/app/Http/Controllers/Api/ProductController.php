<?php

namespace App\Http\Controllers\Api;

use App\Models\Brand;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ProductController extends AdminResourceController
{
    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate(['category_id' => ['nullable', 'integer']]);
        $query = Product::query()->with('category:id,name');
        if (isset($filters['category_id'])) {
            $query->where('category_id', $filters['category_id']);
        }

        return $this->listing($request, $query, ['name', 'sku', 'brand']);
    }

    public function show(Product $product): JsonResponse
    {
        $product->load(['category:id,name,is_active', 'images' => fn ($query) => $query->orderBy('sort_order')->orderBy('id')]);

        return response()->json(['data' => [
            ...$product->attributesToArray(),
            'cost_price' => $product->cost_price,
            'category' => $product->category,
            'image_urls' => $product->images->sortByDesc('is_primary')->pluck('image_path')->filter()->map(fn ($path) => $this->imageUrl($path))->values(),
            'media' => $product->images->map(fn ($image) => [
                'id' => $image->id,
                'url' => $this->imageUrl($image->image_path),
                'cover' => (bool) $image->is_primary,
            ]),
            'store_visible' => ! $product->auction_only && $product->is_active && $product->category?->is_active
                && ! $product->auctions()->blocksStorePurchase()->exists(),
        ]]);
    }

    public function store(Request $request): JsonResponse
    {
        return $this->saveProduct($request, new Product, 201);
    }

    public function update(Request $request, Product $product): JsonResponse
    {
        return $this->saveProduct($request, $product, 200);
    }

    public function destroy(Product $product): JsonResponse
    {
        if ($product->orderItems()->exists()) {
            return response()->json(['message' => 'Products used in orders cannot be deleted. Deactivate this product instead.'], 409);
        }

        $paths = $this->uploadedPaths($product->images()->pluck('image_path')->all());
        $response = $this->remove($product);
        if ($response->getStatusCode() === 204) {
            $this->removeUploads($paths);
        }

        return $response;
    }

    private function imageUrl(string $path): string
    {
        return str_starts_with($path, 'api/product-media/') ? '/'.$path : asset($path);
    }

    private function saveProduct(Request $request, Product $product, int $status): JsonResponse
    {
        $fields = $this->validated($request, $product);
        $media = $this->validateMedia($request);
        $uploaded = [];
        $removed = [];

        try {
            $product = DB::transaction(function () use ($product, $fields, $media, &$uploaded, &$removed) {
                $record = $product->exists ? Product::query()->lockForUpdate()->findOrFail($product->id) : $product;
                if ($record->exists && ($fields['condition'] ?? $record->condition) !== 'used'
                    && $record->auctions()->blocksStorePurchase()->exists()) {
                    throw ValidationException::withMessages(['condition' => 'This product must stay used while it is reserved for an auction.']);
                }
                $record->forceFill($fields)->save();

                if ($media !== null) {
                    $removed = $this->replaceMedia($record, $media, $uploaded);
                    $record->forceFill(['media_managed' => true])->save();
                }

                return $record;
            });
        } catch (\Throwable $failure) {
            $this->removeUploads($uploaded);
            throw $failure;
        }

        $this->removeUploads($removed);

        return $this->data($product, $status);
    }

    private function validateMedia(Request $request): ?array
    {
        if (! $request->has('media_order')) {
            return null;
        }

        $request->validate([
            'media_order' => ['required', 'json', 'max:1000'],
            'cover' => ['nullable', 'string', 'max:32'],
            'uploads' => ['sometimes', 'array', 'max:12'],
            'uploads.*' => ['required', 'file', 'mimetypes:image/jpeg,image/png,image/webp', 'max:5120', 'dimensions:max_width=6000,max_height=6000'],
        ]);
        $order = json_decode($request->string('media_order')->toString(), true);
        $cover = $request->input('cover');
        $uploads = $request->file('uploads', []);
        $validOrder = is_array($order) && array_is_list($order) && count($order) <= 12
            && collect($order)->every(fn ($key) => is_string($key) && preg_match('/^(existing:[1-9][0-9]{0,18}|upload:[0-9]{1,2})$/D', $key));

        if (! $validOrder || count(array_unique($order)) !== count($order)
            || ($order ? ! in_array($cover, $order, true) : $cover !== null)) {
            throw ValidationException::withMessages(['media_order' => 'Choose a cover and provide a valid order for up to 12 images.']);
        }

        if (array_sum(array_map(fn ($file) => $file->getSize(), $uploads)) > 7 * 1024 * 1024) {
            throw ValidationException::withMessages(['uploads' => 'Upload up to 7 MB of new images per save.']);
        }

        $uploadKeys = array_map(fn ($key) => 'upload:'.$key, array_keys($uploads));
        $expectedKeys = array_filter($order, fn ($key) => str_starts_with($key, 'upload:'));
        if (array_diff($uploadKeys, $expectedKeys) || array_diff($expectedKeys, $uploadKeys)) {
            throw ValidationException::withMessages(['uploads' => 'The selected images did not all upload. Try again.']);
        }

        return compact('order', 'cover', 'uploads');
    }

    private function replaceMedia(Product $product, array $media, array &$uploaded): array
    {
        $images = $product->images()->get()->keyBy('id');
        $kept = [];
        $coverId = null;
        $product->images()->where('is_primary', true)->update(['is_primary' => false]);

        foreach ($media['order'] as $position => $key) {
            [$kind, $id] = explode(':', $key, 2);
            if ($kind === 'existing') {
                $image = $images->get($id);
                if (! $image) {
                    throw ValidationException::withMessages(['media_order' => 'An image no longer belongs to this product. Reload and try again.']);
                }
                $kept[] = $image->id;
            } else {
                $path = $media['uploads'][$id]->store('product-media', 'local');
                if (! $path) {
                    throw ValidationException::withMessages(['uploads' => 'An image could not be stored. Try again.']);
                }
                $uploaded[] = $path;
                $image = $product->images()->make()->forceFill(['image_path' => 'api/'.$path]);
            }

            $image->forceFill(['sort_order' => $position])->save();
            if ($key === $media['cover']) {
                $coverId = $image->id;
            }
        }

        if ($coverId !== null) {
            $product->images()->whereKey($coverId)->update(['is_primary' => true]);
        }

        $removed = $images->except($kept);
        $product->images()->whereIn('id', $removed->modelKeys())->delete();

        return $this->uploadedPaths($removed->pluck('image_path')->all());
    }

    private function uploadedPaths(array $paths): array
    {
        return array_values(array_map(fn ($path) => substr($path, 4), array_filter($paths,
            fn ($path) => preg_match('#^api/product-media/[A-Za-z0-9]{40}\.(?:jpg|jpeg|png|webp)$#D', $path))));
    }

    private function removeUploads(array $paths): void
    {
        if ($paths) {
            Storage::disk('local')->delete($paths);
        }
    }

    private function validated(Request $request, Product $product): array
    {
        $publication = $request->validate(['publication' => ['sometimes', Rule::in(['draft', 'published'])]])['publication'] ?? null;
        $draft = $publication === 'draft';
        $required = $draft ? 'nullable' : 'required';
        $condition = $request->input('condition', $product->condition ?? 'new');
        $auctionOnly = $condition === 'used' && $request->boolean('auction_only', (bool) $product->auction_only);
        $category = Rule::exists('categories', 'id');
        if ($publication === 'published') {
            $category->where('is_active', true);
        }

        $values = $request->validate([
            'category_id' => [$required, 'integer', $category],
            'name' => ['required', 'string', 'max:255'],
            'sku' => [$required, 'string', 'max:255', Rule::unique('products')->ignore($product)],
            'description' => [$required, 'string', 'max:10000'],
            'brand_id' => ['sometimes', 'nullable', 'integer', 'exists:brands,id'],
            'brand' => ['nullable', 'string', 'max:255'],
            'platform' => ['nullable', 'string', 'max:255'],
            'condition' => ['sometimes', 'required', Rule::in(['new', 'used'])],
            'auction_only' => ['sometimes', 'boolean'],
            'price' => [Rule::excludeIf($auctionOnly), $required, 'numeric', 'decimal:0,2', 'between:0,99999999.99'],
            'cost_price' => [$required, 'numeric', 'decimal:0,2', 'between:0,99999999.99'],
            'sale_price' => [Rule::excludeIf($auctionOnly), 'nullable', 'numeric', 'decimal:0,2', 'min:0', 'lt:price'],
            'stock' => [$required, 'integer', 'between:0,4294967295'],
            'is_active' => [$publication === null ? 'required' : 'sometimes', 'boolean'],
        ]);

        if ($publication !== null) {
            $values['is_active'] = ! $draft;
            $values['description'] = $values['description'] ?? '';
            $values['stock'] = $values['stock'] ?? 0;
        }

        $values['auction_only'] = $auctionOnly;
        if ($auctionOnly) {
            $values['price'] = 0;
            $values['sale_price'] = null;
        }

        if (array_key_exists('brand_id', $values)) {
            $values['brand'] = $values['brand_id'] === null
                ? null
                : Brand::query()->findOrFail($values['brand_id'])->name;
        } elseif (array_key_exists('brand', $values) && $values['brand'] !== $product->brand) {
            $values['brand_id'] = $values['brand'] === null
                ? null
                : Brand::query()->where('name', $values['brand'])->value('id');
        }

        return $values;
    }
}
