import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { initialProducts, Product } from '../data/initialProducts.ts';

const router = Router();

// Resolve paths relative to workspace root
const DATA_DIR = path.resolve('./data');
const DATA_FILE = path.join(DATA_DIR, 'products.json');

// Memory fallback to ensure zero runtime crashes on read-only filesystems (e.g. Serverless/Netlify/Vercel)
let inMemoryProducts: Product[] = [...initialProducts];
let useInMemory = false;

// Safe directory initialization
try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch (dirErr) {
  console.warn('Could not initialize products directory, falling back to memory mode.', dirErr);
  useInMemory = true;
}

export function loadProducts(): Product[] {
  if (useInMemory) {
    return inMemoryProducts;
  }
  
  try {
    if (fs.existsSync(DATA_FILE)) {
      const content = fs.readFileSync(DATA_FILE, 'utf-8');
      try {
        const fileProducts = JSON.parse(content) as Product[];
        
        // Auto-heal / Auto-merge: make sure all products from initialProducts exist in fileProducts
        let modified = false;
        const merged = [...fileProducts];
        for (const initP of initialProducts) {
          const exists = merged.some(p => p.id === initP.id || p.codigo === initP.codigo);
          if (!exists) {
            merged.push(initP);
            modified = true;
          }
        }
        
        if (modified) {
          merged.sort((a, b) => a.id - b.id);
          try {
            saveProducts(merged);
          } catch (saveErr) {
            console.warn('Auto-healing write failed, reverting to in-memory.', saveErr);
            inMemoryProducts = merged;
            useInMemory = true;
          }
          return merged;
        }
        return fileProducts;
      } catch (jsonErr) {
        console.error('Invalid JSON file. Re-initializing data file with initial list.', jsonErr);
        try {
          fs.writeFileSync(DATA_FILE, JSON.stringify(initialProducts, null, 2), 'utf-8');
        } catch (writeErr) {
          console.warn('Failed to overwrite invalid file, fallback to memory storage.', writeErr);
          inMemoryProducts = [...initialProducts];
          useInMemory = true;
        }
        return initialProducts;
      }
    } else {
      // Create fresh file
      try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(initialProducts, null, 2), 'utf-8');
      } catch (writeErr) {
        console.warn('Could not save initial products to file, fallback to memory storage.', writeErr);
        inMemoryProducts = [...initialProducts];
        useInMemory = true;
      }
      return initialProducts;
    }
  } catch (err) {
    console.error('Uncaught error loading products from file, fallback to memory:', err);
    useInMemory = true;
    inMemoryProducts = [...initialProducts];
    return inMemoryProducts;
  }
}

export function saveProducts(products: Product[]) {
  if (useInMemory) {
    inMemoryProducts = products;
    return;
  }
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(products, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving products to file. Switched to persistent memory fallback mode.', err);
    useInMemory = true;
    inMemoryProducts = products;
  }
}

router.get('/products', (req: Request, res: Response) => {
  const products = loadProducts();
  res.json(products);
});

router.post('/products/reset', (req: Request, res: Response) => {
  saveProducts(initialProducts);
  res.json({ success: true, products: initialProducts });
});

router.post('/products/save-all', (req: Request, res: Response) => {
  const products = req.body as Product[];
  if (!Array.isArray(products)) {
    return res.status(400).json({ error: 'Body must be an array of products' });
  }
  saveProducts(products);
  res.json({ success: true, products });
});

router.post('/products/reduce-stock', (req: Request, res: Response) => {
  const items = req.body as { id: number; quantity: number }[];
  if (!Array.isArray(items)) {
    return res.status(400).json({ error: 'Body must be an array of items to reduce' });
  }
  const products = loadProducts();
  for (const item of items) {
    const product = products.find(p => p.id === item.id);
    if (product) {
      product.estoque = Math.max(0, product.estoque - item.quantity);
    }
  }
  saveProducts(products);
  res.json({ success: true, products });
});

export default router;
