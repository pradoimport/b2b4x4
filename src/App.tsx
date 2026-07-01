import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  ShoppingCart, 
  Filter, 
  Plus, 
  Minus, 
  FileText, 
  Settings, 
  X, 
  Check, 
  LogOut, 
  Edit3, 
  Save, 
  ChevronDown, 
  Truck, 
  RefreshCw, 
  Trash2,
  Lock,
  User,
  Phone,
  Calendar
} from 'lucide-react';
import { Product, initialProducts } from './data/initialProducts.ts';
import { extractModelo, extractAro, extractMedida, formatCurrency } from './utils/productUtils.ts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import logoImg from './assets/images/logo.jpg';
import heroBgImg from './assets/images/hero-bg.jpg';

const ImportBrazilLogo = ({ className = "w-full h-full" }: { className?: string }) => {
  return (
    <svg 
      viewBox="0 0 300 300" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg" 
      className={className}
    >
      {/* Background (#d52222) */}
      <rect width="300" height="300" rx="40" fill="#d52222" />
      
      {/* 4x4 Logo Group */}
      <g transform="translate(0, 25)">
        {/* Left '4' (Black) */}
        <path 
          d="M 65,10 L 95,10 L 95,90 L 65,90 L 65,75 L 10,75 L 10,65 L 65,10 Z" 
          fill="#111827" 
          fillRule="evenodd" 
        />
        <polygon points="65,30 35,60 65,60" fill="white" />
        {/* Left '4' bottom-left square notch */}
        <rect x="10" y="75" width="20" height="15" fill="#111827" />
        
        {/* Central 'X' (Red) */}
        <path 
          d="M 110,10 L 135,10 L 150,35 L 165,10 L 190,10 L 165,50 L 190,90 L 165,90 L 150,65 L 135,90 L 110,90 L 135,50 Z" 
          fill="#e31e24" 
        />
        
        {/* Right '4' (Black) */}
        <path 
          d="M 260,10 L 290,10 L 290,90 L 260,90 L 260,75 L 205,75 L 205,65 L 260,10 Z" 
          fill="#111827" 
          fillRule="evenodd" 
        />
        <polygon points="260,30 230,60 260,60" fill="white" />
        {/* Right '4' bottom-left square notch */}
        <rect x="205" y="75" width="20" height="15" fill="#111827" />
      </g>
      
      {/* 'IMPORT' Text */}
      <text 
        x="150" 
        y="175" 
        textAnchor="middle" 
        fill="#111827" 
        style={{ 
          fontFamily: '"Space Grotesk", "Inter", sans-serif', 
          fontWeight: 900, 
          fontSize: '32px', 
          letterSpacing: '0.15em' 
        }}
      >
        IMPORT
      </text>
      
      {/* 'BRAZIL' Text */}
      <text 
        x="151" 
        y="215" 
        textAnchor="middle" 
        fill="#111827" 
        style={{ 
          fontFamily: '"Space Grotesk", "Inter", sans-serif', 
          fontWeight: 900, 
          fontSize: '18px', 
          letterSpacing: '0.45em' 
        }}
      >
        BRAZIL
      </text>
    </svg>
  );
};

export default function App() {
  // Products states
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Cart state: mapping product.id -> quantity selected
  const [cart, setCart] = useState<Record<number, number>>({});

  // Active filters
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedAro, setSelectedAro] = useState<string>('Todos');
  const [selectedMedida, setSelectedMedida] = useState<string>('Todas');
  const [selectedModelos, setSelectedModelos] = useState<string[]>([]); // Empty means all

  // Order modal states
  const [isOrderModalOpen, setIsOrderModalOpen] = useState<boolean>(false);
  const [isCartModalOpen, setIsCartModalOpen] = useState<boolean>(false);
  const [clientName, setClientName] = useState<string>('');
  const [vendedorName, setVendedorName] = useState('');
  const [clientPhone, setClientPhone] = useState('');

  // Admin access secret trigger
  const [logoClicks, setLogoClicks] = useState<number>(0);
  const [logoTimer, setLogoTimer] = useState<NodeJS.Timeout | null>(null);
  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(false);

  // Admin management states
  const [adminSearchTerm, setAdminSearchTerm] = useState<string>('');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isSavingAdmin, setIsSavingAdmin] = useState<boolean>(false);

  // Load products from API
  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/products');
      if (!res.ok) {
        throw new Error('Falha ao carregar produtos do servidor');
      }
      const data = await res.json();
      setProducts(data);
      // Cache the loaded data in localStorage
      localStorage.setItem('b2b_products_cache', JSON.stringify(data));
      setError(null);
    } catch (err: any) {
      console.warn('Backend API not available, using client-side storage cache.', err);
      // Try loading from localStorage cache
      const cached = localStorage.getItem('b2b_products_cache');
      if (cached) {
        try {
          setProducts(JSON.parse(cached));
          setError(null);
        } catch (parseErr) {
          console.error('Error parsing cached products, loading initial list.', parseErr);
          setProducts(initialProducts);
          localStorage.setItem('b2b_products_cache', JSON.stringify(initialProducts));
          setError(null);
        }
      } else {
        // Fallback to initialProducts
        setProducts(initialProducts);
        localStorage.setItem('b2b_products_cache', JSON.stringify(initialProducts));
        setError(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // Format Phone input automatically (e.g. (99) 99999-9999)
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 11) value = value.slice(0, 11);
    
    if (value.length > 10) {
      // (99) 99999-9999
      value = `(${value.slice(0, 2)}) ${value.slice(2, 7)}-${value.slice(7)}`;
    } else if (value.length > 6) {
      // (99) 9999-9999
      value = `(${value.slice(0, 2)}) ${value.slice(2, 6)}-${value.slice(6)}`;
    } else if (value.length > 2) {
      value = `(${value.slice(0, 2)}) ${value.slice(2)}`;
    } else if (value.length > 0) {
      value = `(${value}`;
    }
    setClientPhone(value);
  };

  // Click logo hidden behavior: click 5 times to activate admin
  const handleLogoClick = () => {
    // Increment clicks
    setLogoClicks((prev) => {
      const next = prev + 1;
      if (next >= 5) {
        setIsAdminOpen(true);
        // Reset count
        if (logoTimer) clearTimeout(logoTimer);
        return 0;
      }
      return next;
    });

    // Reset clicks after 2.5 seconds of inactivity
    if (logoTimer) clearTimeout(logoTimer);
    const timer = setTimeout(() => {
      setLogoClicks(0);
    }, 2500);
    setLogoTimer(timer);
  };

  // Alternative long-press trigger for Logo
  const longPressTimeout = useRef<NodeJS.Timeout | null>(null);
  const handleLogoMouseDown = () => {
    longPressTimeout.current = setTimeout(() => {
      setIsAdminOpen(true);
    }, 3000);
  };
  const handleLogoMouseUp = () => {
    if (longPressTimeout.current) {
      clearTimeout(longPressTimeout.current);
    }
  };

  // Cart operations
  const updateCartQty = (productId: number, qty: number, stock: number) => {
    if (qty < 0) return;
    if (qty > stock) {
      alert(`Quantidade indisponível. Estoque máximo de ${stock} unidades.`);
      return;
    }
    setCart((prev) => {
      const updated = { ...prev };
      if (qty === 0) {
        delete updated[productId];
      } else {
        updated[productId] = qty;
      }
      return updated;
    });
  };

  const clearCart = () => {
    setCart({});
  };

  // Calculated properties from products data
  const distinctAros: string[] = (Array.from(new Set(products.map((p) => extractAro(p.codigo)))).sort((a: string, b: string) => {
    const numA = parseInt(a.replace(/\D/g, '')) || 0;
    const numB = parseInt(b.replace(/\D/g, '')) || 0;
    return numA - numB;
  }) as unknown) as string[];

  const distinctMedidas: string[] = (Array.from(new Set(products.map((p) => extractMedida(p.codigo)))).sort() as unknown) as string[];

  const modelosList = ['AT', 'XT', 'XT2', 'RT', 'RT+', 'MT', 'GTS', 'Outros'];

  // Filter products for catalog
  const filteredProducts = products.filter((product) => {
    // 1. General search (by code or description)
    const matchesSearch = 
      product.codigo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.descricao.toLowerCase().includes(searchTerm.toLowerCase());

    // 2. Aro filter
    const productAro = extractAro(product.codigo);
    const matchesAro = selectedAro === 'Todos' || productAro === selectedAro;

    // 3. Medida filter
    const productMedida = extractMedida(product.codigo);
    const matchesMedida = selectedMedida === 'Todas' || productMedida === selectedMedida;

    // 4. Modelo filter (Multiple selection)
    const productModelo = extractModelo(product.codigo, product.descricao);
    const matchesModelo = selectedModelos.length === 0 || selectedModelos.includes(productModelo);

    return matchesSearch && matchesAro && matchesMedida && matchesModelo;
  });

  // Cart calculations
  const totalItems: number = (Object.values(cart) as number[]).reduce((acc: number, qty: number) => acc + qty, 0);
  const totalPrice: number = (Object.entries(cart) as [string, number][]).reduce((acc: number, [idStr, qty]: [string, number]) => {
    const p = products.find((prod) => prod.id === parseInt(idStr));
    return acc + (p ? p.distribuicao * qty : 0);
  }, 0);

  // Toggle model badge
  const toggleModelo = (modelo: string) => {
    setSelectedModelos((prev) => 
      prev.includes(modelo) ? prev.filter((m) => m !== modelo) : [...prev, modelo]
    );
  };

  // Generate Order PDF and update database stock
  const handleGenerateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName || !vendedorName || !clientPhone) {
      alert('Por favor, preencha todos os campos obrigatórios.');
      return;
    }

    const selectedItems = (Object.entries(cart) as [string, number][]).map(([idStr, qty]) => {
      const prod = products.find((p) => p.id === parseInt(idStr))!;
      return {
        ...prod,
        quantity: qty,
        subtotal: prod.distribuicao * qty
      };
    }).filter(item => item.quantity > 0);

    if (selectedItems.length === 0) {
      alert('Nenhum item selecionado no pedido.');
      return;
    }

    try {
      // 1. Send update stock request to Express API
      const stockUpdatePayload = selectedItems.map(item => ({
        id: item.id,
        quantity: item.quantity
      }));

      let updatedList = products;
      let apiSuccess = false;

      try {
        const res = await fetch('/api/products/reduce-stock', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(stockUpdatePayload)
        });

        if (res.ok) {
          const resData = await res.json();
          if (resData.products) {
            updatedList = resData.products;
            apiSuccess = true;
          }
        }
      } catch (apiErr) {
        console.warn('Backend API not available for stock reduction, falling back to local storage update.', apiErr);
      }

      if (!apiSuccess) {
        // Calculate new stocks locally
        updatedList = products.map((p) => {
          const itemInCart = selectedItems.find((item) => item.id === p.id);
          if (itemInCart) {
            return {
              ...p,
              estoque: Math.max(0, p.estoque - itemInCart.quantity)
            };
          }
          return p;
        });
      }

      // Save to state and client-side cache
      setProducts(updatedList);
      localStorage.setItem('b2b_products_cache', JSON.stringify(updatedList));

      // 2. Generate PDF using jsPDF and jspdf-autotable
      const doc = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4'
      });

      const today = new Date().toLocaleDateString('pt-BR');

      // --- PDF DESIGN STYLES & LAYOUT ---
      // Header Banner (Dark Steel Background)
      doc.setFillColor(15, 23, 42); // slate-900
      doc.rect(0, 0, 210, 40, 'F');

      // Title
      doc.setTextColor(255, 255, 255);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(22);
      doc.text('4X4 IMPORT', 14, 16);
      
      doc.setFontSize(14);
      doc.setTextColor(249, 115, 22); // Orange Accent #F97316
      doc.text('PEDIDO OFF ROAD', 14, 24);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(156, 163, 175); // light gray
      doc.text('Linha Venom Power | Valores sujeitos a conferência de estoque, condição e frete', 14, 32);

      // Page Badge on Top Right
      doc.setFillColor(249, 115, 22);
      doc.roundedRect(165, 10, 32, 8, 2, 2, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9);
      doc.text('PAGINA 1/1', 171, 15.5);

      // Metadata Info Cards below Header
      doc.setFillColor(241, 245, 249); // slate-100
      doc.roundedRect(12, 45, 186, 26, 2, 2, 'F');

      doc.setTextColor(30, 41, 59); // slate-800
      doc.setFontSize(10);
      
      // Left Column Metadata
      doc.setFont('Helvetica', 'bold');
      doc.text('CLIENTE:', 16, 52);
      doc.setFont('Helvetica', 'normal');
      doc.text(clientName.toUpperCase(), 38, 52);

      doc.setFont('Helvetica', 'bold');
      doc.text('TELEFONE:', 16, 60);
      doc.setFont('Helvetica', 'normal');
      doc.text(clientPhone, 38, 60);

      // Right Column Metadata
      doc.setFont('Helvetica', 'bold');
      doc.text('VENDEDOR:', 110, 52);
      doc.setFont('Helvetica', 'normal');
      doc.text(vendedorName.toUpperCase(), 138, 52);

      doc.setFont('Helvetica', 'bold');
      doc.text('DATA EMISSÃO:', 110, 60);
      doc.setFont('Helvetica', 'normal');
      doc.text(today, 144, 60);

      // Table of Items
      const tableBody = selectedItems.map((item, index) => {
        return [
          index + 1,
          item.codigo,
          item.descricao,
          extractModelo(item.codigo, item.descricao),
          extractAro(item.codigo),
          extractMedida(item.codigo),
          formatCurrency(item.distribuicao),
          item.quantity,
          formatCurrency(item.subtotal)
        ];
      });

      autoTable(doc, {
        startY: 78,
        head: [['#', 'Código', 'Descrição', 'Modelo', 'Aro', 'Medida', 'Preço Dist.', 'Qtd', 'Subtotal']],
        body: tableBody,
        theme: 'striped',
        headStyles: {
          fillColor: [15, 23, 42],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          fontSize: 9,
          halign: 'center'
        },
        columnStyles: {
          0: { cellWidth: 8, halign: 'center' },
          1: { cellWidth: 25, fontStyle: 'bold' },
          2: { cellWidth: 50 },
          3: { cellWidth: 15, halign: 'center' },
          4: { cellWidth: 12, halign: 'center' },
          5: { cellWidth: 22, halign: 'center' },
          6: { cellWidth: 22, halign: 'right' },
          7: { cellWidth: 10, halign: 'center' },
          8: { cellWidth: 22, halign: 'right' }
        },
        styles: {
          fontSize: 8.5,
          cellPadding: 2.5
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252]
        }
      });

      // Summation box after the table
      const finalY = (doc as any).lastAutoTable.finalY + 8;
      
      doc.setFillColor(30, 41, 59); // slate-800
      doc.roundedRect(110, finalY, 88, 22, 2, 2, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(`Qtd Total de Itens:`, 114, finalY + 8);
      doc.setFont('Helvetica', 'normal');
      doc.text(`${totalItems} pneus`, 160, finalY + 8);

      doc.setTextColor(249, 115, 22); // Orange Accent
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(`VALOR TOTAL PEDIDO:`, 114, finalY + 16);
      doc.text(formatCurrency(totalPrice), 160, finalY + 16);

      // PDF Footer note
      doc.setTextColor(148, 163, 184); // slate-400
      doc.setFont('Helvetica', 'italic');
      doc.setFontSize(8);
      doc.text('Este documento é uma cópia formal do pedido de importação de pneus off-road Venom Power.', 14, finalY + 30);
      doc.text('4x4 Import - Pedido Venom Power', 14, finalY + 34);

      // Save PDF
      doc.save(`Pedido_4X4Import_${clientName.replace(/\s+/g, '_')}_${today.replace(/\//g, '-')}.pdf`);

      // 3. Clear cart and close modal
      clearCart();
      setIsOrderModalOpen(false);
      alert('Pedido gerado com sucesso! O estoque foi atualizado e o arquivo PDF foi gerado para download.');

    } catch (err: any) {
      console.error(err);
      alert(`Erro ao salvar pedido no servidor: ${err.message || err}`);
    }
  };

  // Open Quick Edit modal for administrative action
  const startEditProduct = (prod: Product) => {
    setEditingProduct({ ...prod });
  };

  // Handle saving edits inside Admin Panel
  const handleSaveAdminProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    setIsSavingAdmin(true);
    const updatedList = products.map((p) => (p.id === editingProduct.id ? editingProduct : p));

    try {
      // Call API to save all
      const res = await fetch('/api/products/save-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedList)
      });

      if (!res.ok) {
        throw new Error('Falha ao gravar alterações no servidor.');
      }

      const resData = await res.json();
      if (resData.products) {
        setProducts(resData.products);
        localStorage.setItem('b2b_products_cache', JSON.stringify(resData.products));
      } else {
        setProducts(updatedList);
        localStorage.setItem('b2b_products_cache', JSON.stringify(updatedList));
      }

      setEditingProduct(null);
      alert(`Produto #${editingProduct.id} (${editingProduct.codigo}) atualizado com sucesso!`);
    } catch (err: any) {
      console.warn('Backend API not available, saving changes in client-side storage.', err);
      // Fallback
      setProducts(updatedList);
      localStorage.setItem('b2b_products_cache', JSON.stringify(updatedList));
      setEditingProduct(null);
      alert(`Produto #${editingProduct.id} (${editingProduct.codigo}) atualizado com sucesso (Salvo localmente no navegador)!`);
    } finally {
      setIsSavingAdmin(false);
    }
  };

  const handleResetDatabase = async () => {
    if (!window.confirm('Tem certeza de que deseja restaurar o banco de dados original? Isso irá redefinir o estoque e todas as alterações feitas.')) {
      return;
    }
    try {
      setLoading(true);
      const res = await fetch('/api/products/reset', { method: 'POST' });
      if (!res.ok) {
        throw new Error('Falha ao restaurar banco de dados.');
      }
      const data = await res.json();
      setProducts(data.products);
      localStorage.setItem('b2b_products_cache', JSON.stringify(data.products));
      setCart({});
      alert('Banco de dados restaurado com sucesso para a lista padrão com 100 produtos!');
    } catch (err: any) {
      console.warn('Backend API not available, resetting changes in client-side storage.', err);
      // Fallback
      setProducts(initialProducts);
      localStorage.setItem('b2b_products_cache', JSON.stringify(initialProducts));
      setCart({});
      alert('Banco de dados restaurado com sucesso para a lista padrão (Redefinido localmente no navegador)!');
    } finally {
      setLoading(false);
    }
  };

  // Admin filter products
  const adminFilteredProducts = products.filter((product) => {
    return (
      product.codigo.toLowerCase().includes(adminSearchTerm.toLowerCase()) ||
      product.descricao.toLowerCase().includes(adminSearchTerm.toLowerCase())
    );
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans select-none antialiased">
      
      {/* HEADER BAR */}
      <header id="app-header" className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80 shadow-sm px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          
          {/* Brand Logo with Hidden Admin Action */}
          <div 
            id="brand-logo"
            onClick={handleLogoClick}
            onMouseDown={handleLogoMouseDown}
            onMouseUp={handleLogoMouseUp}
            className="flex items-center space-x-3 cursor-pointer group select-none active:scale-95 transition-transform"
            title="Clique 5 vezes ou segure por 3s para o Painel Admin"
          >
            <div className="w-10 h-10 overflow-hidden rounded-lg bg-white shadow-md border border-slate-200/80 flex items-center justify-center shrink-0 group-hover:border-orange-500/50 transition-colors">
              <img 
                src={logoImg} 
                alt="4X4 Import Logo" 
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain p-0.5"
              />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-black tracking-tight text-slate-900 group-hover:text-orange-600 transition-colors">
                  4X4 IMPORT
                </span>
                <span className="px-1.5 py-0.5 bg-slate-100 text-[10px] text-slate-500 rounded uppercase font-bold border border-slate-200">
                  B2B
                </span>
              </div>
              <p className="text-[10px] text-slate-500 tracking-wider font-semibold uppercase">
                Venom Power Line
              </p>
            </div>
          </div>

          {/* Quick status & Admin link */}
          <div className="flex items-center space-x-4">
            <button 
              id="admin-trigger-button"
              onClick={() => setIsAdminOpen(true)}
              className="flex items-center space-x-1.5 text-xs text-slate-600 hover:text-orange-600 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg border border-slate-200 transition-all font-semibold"
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Gerenciador</span>
            </button>
            <div className="hidden sm:flex items-center space-x-2 text-xs bg-slate-100/60 text-slate-600 px-3 py-1.5 rounded-lg border border-slate-200/80">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="font-semibold text-slate-600">Catálogo Conectado</span>
            </div>
          </div>
          
        </div>
      </header>

      {/* ERROR BANNER */}
      {error && (
        <div id="error-banner" className="bg-red-50 border-b border-red-200 text-red-700 text-sm py-2 px-4 text-center font-semibold">
          {error}. <button onClick={fetchProducts} className="underline hover:text-red-900 font-bold ml-2">Tentar novamente</button>
        </div>
      )}

      {/* MAIN LAYOUT CONTAINER */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 pb-32">
        
        {/* WELCOME BANNER */}
        <section id="welcome-section" className="mb-6 relative rounded-2xl overflow-hidden border border-slate-800 p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl">
          {/* Background Image & Overlay */}
          <div className="absolute inset-0 z-0">
            <img 
              src={heroBgImg} 
              alt="B2B Off-road Background" 
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/85 to-slate-950/70" />
          </div>

          <div className="z-10">
            <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
              Catálogo de Pedidos B2B
            </h1>
            <p className="text-slate-300 text-sm mt-1.5 max-w-xl leading-relaxed">
              Selecione as medidas, quantifique os pneus Venom Power off-road e emita seu PDF timbrado em segundos. Estoque com atualização em tempo real.
            </p>
          </div>
          <div className="z-10 bg-black/40 backdrop-blur-md rounded-xl p-3 border border-white/10 flex flex-col items-center min-w-[140px] text-center shadow-lg">
            <span className="text-[10px] uppercase font-bold text-slate-300 tracking-wider">Itens no Catálogo</span>
            <span className="text-3xl font-black text-white mt-1">{products.length}</span>
            <span className="text-[10px] text-orange-400 font-semibold mt-0.5">100% Venom Power</span>
          </div>
        </section>

        {/* CONTROLS & FILTERS PANEL */}
        <section id="filters-section" className="bg-white rounded-2xl border border-slate-200/80 p-6 mb-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center space-x-2 text-slate-900">
              <Filter className="w-4 h-4 text-orange-600" />
              <h2 className="font-extrabold text-xs tracking-wider uppercase text-slate-800">Filtros Avançados</h2>
            </div>
            {(selectedAro !== 'Todos' || selectedMedida !== 'Todas' || selectedModelos.length > 0 || searchTerm !== '') && (
              <button 
                onClick={() => {
                  setSearchTerm('');
                  setSelectedAro('Todos');
                  setSelectedMedida('Todas');
                  setSelectedModelos([]);
                }}
                className="text-xs text-orange-600 hover:text-orange-700 font-bold transition-colors"
              >
                Limpar Todos os Filtros
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            
            {/* 1. General Search (4 columns) */}
            <div className="lg:col-span-4 space-y-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Busca Geral (Código / Descrição)
              </label>
              <div className="relative">
                <input 
                  type="text"
                  placeholder="Pesquise por código ou nome..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all font-medium"
                />
                <Search className="w-4.5 h-4.5 text-slate-400 absolute left-3 top-3" />
                {searchTerm && (
                  <button 
                    onClick={() => setSearchTerm('')}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* 2. Medida Dropdown (4 columns) */}
            <div className="lg:col-span-4 space-y-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Filtrar por Medida
              </label>
              <div className="relative">
                <select 
                  value={selectedMedida}
                  onChange={(e) => setSelectedMedida(e.target.value)}
                  className="w-full appearance-none bg-slate-50 border border-slate-200/80 rounded-xl py-2.5 px-4 pr-10 text-sm text-slate-900 font-medium focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 focus:bg-white transition-all cursor-pointer"
                >
                  <option value="Todas">Todas as Medidas ({distinctMedidas.length})</option>
                  {distinctMedidas.map((medida) => (
                    <option key={medida} value={medida}>
                      {medida}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
              </div>
            </div>

            {/* 3. Aro Dropdown (4 columns) */}
            <div className="lg:col-span-4 space-y-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Filtrar por Aro
              </label>
              <div className="relative">
                <select 
                  value={selectedAro}
                  onChange={(e) => setSelectedAro(e.target.value)}
                  className="w-full appearance-none bg-slate-50 border border-slate-200/80 rounded-xl py-2.5 px-4 pr-10 text-sm text-slate-900 font-medium focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 focus:bg-white transition-all cursor-pointer"
                >
                  <option value="Todos">Todos os Aros ({distinctAros.length})</option>
                  {distinctAros.map((aro) => (
                    <option key={aro} value={aro}>
                      Aro {aro.replace(/\D/g, '')} ({aro})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
              </div>
            </div>

          </div>

          {/* 4. Modelo Badges Filter */}
          <div className="pt-3 border-t border-slate-100">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">
              Filtrar por Modelo de Pneu (Venom Line)
            </span>
            <div className="flex flex-wrap gap-2">
              {modelosList.map((modelo) => {
                const isActive = selectedModelos.includes(modelo);
                // Count products of this specific model in database
                const modelCount = products.filter(p => extractModelo(p.codigo, p.descricao) === modelo).length;
                
                return (
                  <button
                    key={modelo}
                    onClick={() => toggleModelo(modelo)}
                    className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border tracking-wide transition-all ${
                      isActive 
                        ? 'bg-orange-600 text-white border-orange-500 shadow-md shadow-orange-600/10' 
                        : 'bg-slate-50 text-slate-600 border-slate-200/80 hover:text-slate-900 hover:border-slate-300'
                    }`}
                  >
                    <span>{modelo}</span>
                    <span className={`px-1.5 py-0.2 ml-1 rounded text-[9px] ${
                      isActive ? 'bg-orange-700 text-white' : 'bg-slate-200 text-slate-500'
                    }`}>
                      {modelCount}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* CATALOG LIST CONTENT */}
        {loading ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-slate-200 flex flex-col items-center justify-center space-y-4 shadow-sm">
            <RefreshCw className="w-10 h-10 text-orange-600 animate-spin" />
            <p className="text-slate-600 font-medium">Carregando catálogo de produtos...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 flex flex-col items-center justify-center space-y-3 shadow-sm">
            <Filter className="w-12 h-12 text-slate-300" />
            <h3 className="text-lg font-bold text-slate-800">Nenhum pneu encontrado</h3>
            <p className="text-slate-500 text-sm max-w-md">
              Não encontramos nenhum produto que corresponda aos filtros aplicados. Tente limpar os filtros ou digitar uma busca diferente.
            </p>
            <button 
              onClick={() => {
                setSearchTerm('');
                setSelectedAro('Todos');
                setSelectedMedida('Todas');
                setSelectedModelos([]);
              }}
              className="mt-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-bold border border-slate-200 transition-colors"
            >
              Ver Todos os Produtos
            </button>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold text-slate-500">
                Exibindo <span className="text-slate-950 font-extrabold">{filteredProducts.length}</span> de <span className="text-slate-950 font-extrabold">{products.length}</span> pneus
              </span>
              <span className="text-xs font-semibold text-slate-400">
                Organizado de forma compacta e de fácil leitura
              </span>
            </div>

            {/* DESKTOP LIST VIEW - Ultra detailed responsive table */}
            <div className="hidden lg:block bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 tracking-wider uppercase">
                    <th className="py-4 px-4 text-center w-12">#</th>
                    <th className="py-4 px-4 w-28">Código</th>
                    <th className="py-4 px-4">Descrição Completa</th>
                    <th className="py-4 px-4 text-center w-24">Modelo</th>
                    <th className="py-4 px-4 text-center w-20">Aro</th>
                    <th className="py-4 px-4 text-center w-28">Medida</th>
                    <th className="py-4 px-4 text-right w-36">Preço Dist.</th>
                    <th className="py-4 px-4 text-center w-24">Estoque</th>
                    <th className="py-4 px-4 text-center w-36">Quantidade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredProducts.map((product, index) => {
                    const model = extractModelo(product.codigo, product.descricao);
                    const aro = extractAro(product.codigo);
                    const medida = extractMedida(product.codigo);
                    const qtyInCart = cart[product.id] || 0;
                    const isOutOfStock = product.estoque === 0;

                    return (
                      <tr 
                        key={product.id} 
                        className={`hover:bg-slate-50/50 transition-colors text-sm ${
                          qtyInCart > 0 ? 'bg-orange-50/20' : ''
                        }`}
                      >
                        {/* ID */}
                        <td className="py-3.5 px-4 text-center font-mono text-xs text-slate-400">
                          {product.id}
                        </td>
                        {/* CODE */}
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900 tracking-tight">
                          {product.codigo}
                        </td>
                        {/* DESCRIPTION */}
                        <td className="py-3.5 px-4 font-medium text-slate-700">
                          {product.descricao}
                        </td>
                        {/* MODEL TAG */}
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-block px-2.5 py-0.5 rounded text-[10px] font-black tracking-wider uppercase bg-slate-100 text-slate-600 border border-slate-200">
                            {model}
                          </span>
                        </td>
                        {/* ARO */}
                        <td className="py-3.5 px-4 text-center font-bold text-slate-700">
                          {aro}
                        </td>
                        {/* MEDIDA */}
                        <td className="py-3.5 px-4 text-center font-mono text-slate-600">
                          {medida}
                        </td>
                        {/* DISTRIBUTION PRICE */}
                        <td className="py-3.5 px-4 text-right font-mono font-black text-orange-600">
                          {formatCurrency(product.distribuicao)}
                        </td>
                        {/* STOCK */}
                        <td className="py-3.5 px-4 text-center">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            isOutOfStock 
                              ? 'bg-red-50 text-red-600 border border-red-200' 
                              : product.estoque <= 5 
                              ? 'bg-amber-50 text-amber-600 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}>
                            {product.estoque} un
                          </span>
                        </td>
                        {/* QUANTITY SELECTOR */}
                        <td className="py-3.5 px-4">
                          {isOutOfStock ? (
                            <span className="block text-center text-xs font-bold text-red-600 bg-red-50 py-1.5 rounded-xl border border-red-100">
                              Esgotado
                            </span>
                          ) : (
                            <div className="flex items-center justify-center space-x-1.5">
                              <button
                                onClick={() => updateCartQty(product.id, qtyInCart - 1, product.estoque)}
                                disabled={qtyInCart === 0}
                                className={`p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-slate-800 hover:bg-slate-50 transition-colors ${
                                  qtyInCart === 0 ? 'opacity-30 cursor-not-allowed' : ''
                                }`}
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <input 
                                type="number"
                                min="0"
                                max={product.estoque}
                                value={qtyInCart === 0 ? '' : qtyInCart}
                                onChange={(e) => {
                                  const val = parseInt(e.target.value) || 0;
                                  updateCartQty(product.id, val, product.estoque);
                                }}
                                placeholder="0"
                                className="w-12 bg-slate-50 border border-slate-200 text-center text-sm font-bold text-slate-900 py-1 rounded-lg focus:outline-none focus:bg-white focus:border-orange-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              />
                              <button
                                onClick={() => updateCartQty(product.id, qtyInCart + 1, product.estoque)}
                                disabled={qtyInCart >= product.estoque}
                                className={`p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-slate-800 hover:bg-slate-50 transition-colors ${
                                  qtyInCart >= product.estoque ? 'opacity-30 cursor-not-allowed' : ''
                                }`}
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* MOBILE CARD VIEW */}
            <div className="lg:hidden grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredProducts.map((product) => {
                const model = extractModelo(product.codigo, product.descricao);
                const aro = extractAro(product.codigo);
                const medida = extractMedida(product.codigo);
                const qtyInCart = cart[product.id] || 0;
                const isOutOfStock = product.estoque === 0;

                return (
                  <div 
                    key={product.id}
                    className={`bg-white rounded-xl border p-4 space-y-3 shadow-sm transition-all ${
                      qtyInCart > 0 ? 'border-orange-500 bg-orange-50/10 shadow-sm' : 'border-slate-200/80'
                    }`}
                  >
                    {/* Header line of card */}
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <span className="text-[10px] text-slate-400 font-mono">ID #{product.id}</span>
                        <h4 className="font-mono font-black text-slate-900 text-base tracking-tight">{product.codigo}</h4>
                      </div>
                      <span className="px-2.5 py-0.5 rounded text-[10px] font-black tracking-wider bg-slate-100 text-slate-600 border border-slate-200 uppercase">
                        {model}
                      </span>
                    </div>

                    {/* Description */}
                    <p className="text-sm font-semibold text-slate-700 leading-snug">{product.descricao}</p>

                    {/* Aro & Medida badges */}
                    <div className="grid grid-cols-2 gap-2 text-center text-xs py-1.5 bg-slate-50 rounded-lg border border-slate-100">
                      <div>
                        <span className="text-[10px] text-slate-400 block font-bold uppercase">Aro</span>
                        <span className="font-bold text-slate-700">{aro}</span>
                      </div>
                      <div className="border-l border-slate-200">
                        <span className="text-[10px] text-slate-400 block font-bold uppercase">Medida</span>
                        <span className="font-mono font-bold text-slate-700">{medida}</span>
                      </div>
                    </div>

                    {/* Stock and Price Row */}
                    <div className="flex items-center justify-between pt-1">
                      <div>
                        <span className="text-[10px] text-slate-400 block font-bold uppercase">Distribuição</span>
                        <span className="font-mono font-black text-orange-600 text-base">{formatCurrency(product.distribuicao)}</span>
                      </div>
                      
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block font-bold uppercase">Estoque</span>
                        <span className={`inline-block px-2.5 py-0.5 rounded text-xs font-bold ${
                          isOutOfStock 
                            ? 'bg-red-50 text-red-600 border border-red-100' 
                            : product.estoque <= 5
                            ? 'bg-amber-50 text-amber-600 border border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}>
                          {product.estoque} un
                        </span>
                      </div>
                    </div>

                    {/* Quantity Selector on Mobile */}
                    <div className="pt-2 border-t border-slate-100">
                      {isOutOfStock ? (
                        <button disabled className="w-full bg-red-50 text-red-600 py-2 rounded-xl text-xs font-bold border border-red-100 uppercase">
                          Esgotado
                        </button>
                      ) : (
                        <div className="flex items-center justify-between bg-slate-50 p-1.5 rounded-xl border border-slate-100">
                          <span className="text-xs text-slate-500 font-bold pl-2">Quantidade</span>
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => updateCartQty(product.id, qtyInCart - 1, product.estoque)}
                              disabled={qtyInCart === 0}
                              className={`p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-100 ${
                                qtyInCart === 0 ? 'opacity-35 cursor-not-allowed' : ''
                              }`}
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <input 
                              type="number"
                              value={qtyInCart === 0 ? '' : qtyInCart}
                              onChange={(e) => {
                                  const val = parseInt(e.target.value) || 0;
                                  updateCartQty(product.id, val, product.estoque);
                              }}
                              placeholder="0"
                              className="w-10 text-center font-bold text-slate-800 bg-transparent focus:outline-none"
                            />
                            <button
                              onClick={() => updateCartQty(product.id, qtyInCart + 1, product.estoque)}
                              disabled={qtyInCart >= product.estoque}
                              className={`p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-100 ${
                                qtyInCart >= product.estoque ? 'opacity-35 cursor-not-allowed' : ''
                              }`}
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                  </div>
                );
              })}
            </div>
          </div>
        )}

      </main>

      {/* PERSISTENT FOOTER SUMMARY BAR */}
      <footer id="summary-footer" className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/80 py-4 px-4 shadow-[0_-8px_30px_rgb(0,0,0,0.06)]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Summary calculations */}
          <div className="flex items-center space-x-6">
            <div 
              onClick={() => totalItems > 0 && setIsCartModalOpen(true)}
              className={`flex items-center space-x-3 bg-slate-50 px-4 py-2 rounded-xl border border-slate-200/80 transition-all ${
                totalItems > 0 ? 'cursor-pointer hover:bg-orange-50/50 hover:border-orange-300 active:scale-95' : ''
              }`}
              title={totalItems > 0 ? "Clique para ver detalhes do carrinho" : undefined}
            >
              <div className="p-1.5 bg-orange-600/10 rounded-lg text-orange-600">
                <ShoppingCart className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-bold uppercase">Itens Selecionados</span>
                <span className="text-slate-900 font-extrabold text-base">{totalItems} pneus</span>
              </div>
            </div>

            <div className="flex items-center space-x-3 bg-slate-50 px-4 py-2 rounded-xl border border-slate-200/80">
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block font-bold uppercase">Valor Total do Pedido</span>
                <span className="text-orange-600 font-extrabold text-lg">{formatCurrency(totalPrice)}</span>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto sm:flex-nowrap">
            {totalItems > 0 && (
              <button 
                onClick={() => setIsCartModalOpen(true)}
                className="flex-1 sm:flex-none px-3 sm:px-4 py-2.5 sm:py-3 bg-orange-50 hover:bg-orange-100 text-orange-700 rounded-xl text-[11px] sm:text-xs font-bold border border-orange-200 transition-all flex items-center justify-center space-x-1.5 min-w-[110px]"
                title="Ver detalhes do carrinho"
              >
                <ShoppingCart className="w-3.5 sm:w-4 h-3.5 sm:h-4" />
                <span>Carrinho ({totalItems})</span>
              </button>
            )}
            {totalItems > 0 && (
              <button 
                onClick={clearCart}
                className="px-3 sm:px-4 py-2.5 sm:py-3 bg-slate-100 hover:bg-slate-200 hover:text-red-600 text-slate-600 rounded-xl text-[11px] sm:text-xs font-bold border border-slate-200/80 transition-all flex items-center justify-center space-x-1.5"
                title="Limpar todos os itens selecionados"
              >
                <Trash2 className="w-3.5 sm:w-4 h-3.5 sm:h-4" />
                <span>Limpar</span>
              </button>
            )}
            <button
              id="generate-order-trigger"
              onClick={() => setIsOrderModalOpen(true)}
              disabled={totalItems === 0}
              className={`flex-[2] sm:flex-none px-4 sm:px-8 py-2.5 sm:py-3 bg-orange-600 hover:bg-orange-500 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-lg shadow-orange-600/20 active:scale-95 transition-all flex items-center justify-center space-x-2 ${
                totalItems === 0 ? 'w-full opacity-40 cursor-not-allowed shadow-none hover:bg-orange-600' : ''
              }`}
            >
              <FileText className="w-3.5 sm:w-4 h-3.5 sm:h-4 stroke-[2.5]" />
              <span>Gerar Pedido (PDF)</span>
            </button>
          </div>

        </div>
      </footer>


      {/* MODAL: CART DETAILS */}
      {isCartModalOpen && (
        <div id="cart-details-modal-backdrop" className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div id="cart-details-modal" className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl p-6 shadow-2xl relative overflow-hidden text-slate-800 flex flex-col max-h-[90vh]">
            
            {/* Top Close Button */}
            <button 
              onClick={() => setIsCartModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 bg-slate-50 p-1.5 rounded-lg border border-slate-200 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Title */}
            <div className="flex items-center space-x-2.5 text-slate-900 mb-5 pb-3 border-b border-slate-100">
              <div className="p-2 bg-orange-600/10 rounded-xl text-orange-600 border border-orange-500/20">
                <ShoppingCart className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-slate-900">Itens no Carrinho</h3>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Resumo Detalhado da Seleção Atual</p>
              </div>
            </div>

            {/* Cart Items List */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-3 min-h-[150px] max-h-[50vh]">
              {Object.keys(cart).length === 0 ? (
                <div className="text-center py-12 flex flex-col items-center justify-center space-y-3">
                  <div className="p-4 bg-slate-50 rounded-full text-slate-300">
                    <ShoppingCart className="w-12 h-12" />
                  </div>
                  <h4 className="text-base font-bold text-slate-700">Seu carrinho está vazio</h4>
                  <p className="text-slate-500 text-sm max-w-sm">
                    Nenhum pneu foi selecionado ainda. Explore o catálogo e adicione itens para gerar seu pedido.
                  </p>
                  <button
                    onClick={() => setIsCartModalOpen(false)}
                    className="mt-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-bold border border-slate-200 transition-colors"
                  >
                    Explorar Catálogo
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {Object.keys(cart).map((idStr) => {
                    const productId = parseInt(idStr);
                    const qty = cart[productId] || 0;
                    const product = products.find((p) => p.id === productId);
                    if (!product) return null;

                    const model = extractModelo(product.codigo, product.descricao);
                    const aro = extractAro(product.codigo);
                    const medida = extractMedida(product.codigo);
                    const itemSubtotal = product.distribuicao * qty;

                    return (
                      <div 
                        key={product.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-slate-50 hover:bg-slate-50/80 rounded-xl border border-slate-200/60 transition-all gap-4"
                      >
                        {/* Left Info Column */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2">
                            <span className="font-mono font-black text-slate-900 text-sm tracking-tight">{product.codigo}</span>
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-black tracking-wider bg-white text-slate-600 border border-slate-200 uppercase">
                              {model}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400">ID #{product.id}</span>
                          </div>
                          <p className="text-xs font-semibold text-slate-600 mt-1 truncate max-w-md" title={product.descricao}>
                            {product.descricao}
                          </p>
                          <div className="flex items-center space-x-3 mt-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                            <span>Aro: <span className="text-slate-800">{aro}</span></span>
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-200"></span>
                            <span>Medida: <span className="font-mono text-slate-800">{medida}</span></span>
                          </div>
                        </div>

                        {/* Right Actions & Prices Column */}
                        <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-200/50">
                          
                          {/* Unit price details */}
                          <div className="text-left sm:text-right hidden xs:block">
                            <span className="text-[9px] text-slate-400 block font-bold uppercase">Preço Un.</span>
                            <span className="font-mono text-xs text-slate-700 font-bold">{formatCurrency(product.distribuicao)}</span>
                          </div>

                          {/* Quantity Selector inside cart */}
                          <div className="flex items-center space-x-2 bg-white p-1 rounded-lg border border-slate-200 shadow-sm">
                            <button
                              onClick={() => updateCartQty(product.id, qty - 1, product.estoque)}
                              className="p-1 rounded text-slate-400 hover:text-slate-800 hover:bg-slate-50 transition-colors"
                              title="Diminuir quantidade"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <input
                              type="number"
                              value={qty}
                              onChange={(e) => {
                                const val = parseInt(e.target.value) || 0;
                                updateCartQty(product.id, val, product.estoque);
                              }}
                              className="w-8 text-center font-bold text-slate-800 bg-transparent text-xs focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                            <button
                              onClick={() => updateCartQty(product.id, qty + 1, product.estoque)}
                              disabled={qty >= product.estoque}
                              className={`p-1 rounded text-slate-400 hover:text-slate-800 hover:bg-slate-50 transition-colors ${
                                qty >= product.estoque ? 'opacity-30 cursor-not-allowed' : ''
                              }`}
                              title={qty >= product.estoque ? "Estoque máximo atingido" : "Aumentar quantidade"}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Subtotal of Item */}
                          <div className="text-right min-w-[85px]">
                            <span className="text-[9px] text-slate-400 block font-bold uppercase">Subtotal</span>
                            <span className="font-mono text-sm font-extrabold text-orange-600">{formatCurrency(itemSubtotal)}</span>
                          </div>

                          {/* Remove button */}
                          <button
                            onClick={() => updateCartQty(product.id, 0, product.estoque)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Remover item do carrinho"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Total summary info */}
            {Object.keys(cart).length > 0 && (
              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col xs:flex-row items-center justify-between gap-4 bg-slate-50 -mx-6 -mb-6 p-6">
                <div>
                  <span className="text-xs text-slate-500 font-medium">Quantidade total selecionada:</span>
                  <div className="flex items-baseline space-x-2 mt-0.5">
                    <span className="text-xl font-extrabold text-slate-900">{totalItems}</span>
                    <span className="text-xs text-slate-400 font-bold uppercase">pneus</span>
                  </div>
                </div>

                <div className="text-center xs:text-right">
                  <span className="text-xs text-slate-500 font-medium">Valor total líquido:</span>
                  <div className="text-2xl font-black text-orange-600 font-mono tracking-tight">
                    {formatCurrency(totalPrice)}
                  </div>
                </div>
              </div>
            )}

            {/* Footer Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-5 mt-auto">
              <button
                type="button"
                onClick={() => setIsCartModalOpen(false)}
                className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold rounded-xl border border-slate-200 transition-colors flex items-center justify-center space-x-2 order-2 sm:order-1"
              >
                <span>Continuar Escolhendo</span>
              </button>
              
              {Object.keys(cart).length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setIsCartModalOpen(false);
                    setIsOrderModalOpen(true);
                  }}
                  className="flex-1 py-3 bg-orange-600 hover:bg-orange-500 text-white text-xs font-extrabold rounded-xl shadow-lg shadow-orange-600/10 transition-all flex items-center justify-center space-x-2 order-1 sm:order-2"
                >
                  <FileText className="w-4 h-4" />
                  <span>Avançar para Pedido</span>
                </button>
              )}
            </div>

          </div>
        </div>
      )}


      {/* MODAL: CLIENT & ORDER DETAILS FORM */}
      {isOrderModalOpen && (
        <div id="order-modal-backdrop" className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div id="order-modal" className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 shadow-2xl relative overflow-hidden text-slate-800">
            
            {/* Top Close Button */}
            <button 
              onClick={() => setIsOrderModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 bg-slate-50 p-1.5 rounded-lg border border-slate-200"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Title */}
            <div className="flex items-center space-x-2.5 text-slate-900 mb-4">
              <div className="p-2 bg-orange-600/10 rounded-xl text-orange-600 border border-orange-500/20">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-slate-900">Finalizar Pedido B2B</h3>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Emissão Oficial Timbrada</p>
              </div>
            </div>

            {/* Quick summary box */}
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/80 flex items-center justify-between mb-5">
              <div>
                <span className="text-[10px] text-slate-400 block font-bold uppercase">Total de Itens</span>
                <span className="font-bold text-slate-800 text-sm">{totalItems} pneus</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block font-bold uppercase">Subtotal Distribuição</span>
                <span className="font-extrabold text-orange-600 text-sm">{formatCurrency(totalPrice)}</span>
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleGenerateOrder} className="space-y-4">
              
              {/* Cliente */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center space-x-1">
                  <User className="w-3.5 h-3.5 text-orange-600" />
                  <span>Nome do Cliente <span className="text-red-500">*</span></span>
                </label>
                <input 
                  type="text"
                  required
                  placeholder="Ex: Auto Center Off-Road"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all font-medium"
                />
              </div>

              {/* Vendedor */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center space-x-1">
                  <User className="w-3.5 h-3.5 text-orange-600" />
                  <span>Nome do Vendedor <span className="text-red-500">*</span></span>
                </label>
                <input 
                  type="text"
                  required
                  placeholder="Ex: Carlos Silva"
                  value={vendedorName}
                  onChange={(e) => setVendedorName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all font-medium"
                />
              </div>

              {/* Telefone */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center space-x-1">
                  <Phone className="w-3.5 h-3.5 text-orange-600" />
                  <span>Telefone <span className="text-red-500">*</span></span>
                </label>
                <input 
                  type="tel"
                  required
                  placeholder="Ex: (11) 99999-9999"
                  value={clientPhone}
                  onChange={handlePhoneChange}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all font-medium"
                />
              </div>

              {/* Notes */}
              <p className="text-[10px] text-slate-400 leading-relaxed pt-1">
                Ao clicar em Confirmar, o sistema irá: <br />
                1. Abater instantaneamente o estoque selecionado no banco de dados. <br />
                2. Gerar e baixar o PDF timbrado oficial <span className="text-slate-900 font-semibold">4X4 IMPORT</span>.
              </p>

              {/* Actions */}
              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsOrderModalOpen(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold rounded-xl border border-slate-200 transition-colors"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-orange-600 hover:bg-orange-500 text-white text-xs font-extrabold rounded-xl shadow-lg shadow-orange-600/10 active:scale-95 transition-all"
                >
                  Gerar & Abater Estoque
                </button>
              </div>

            </form>

          </div>
        </div>
      )}


      {/* HIDDEN ADMIN PANEL OVERLAY (GERENCIADOR COMPLETO / CRUD) */}
      {isAdminOpen && (
        <div id="admin-panel-backdrop" className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm overflow-y-auto p-2 sm:p-4 md:p-8 flex items-start justify-center min-h-screen">
          <div id="admin-panel" className="bg-white border border-slate-200 rounded-2xl w-full max-w-7xl p-4 sm:p-6 shadow-2xl relative space-y-4 sm:space-y-6 my-2 sm:my-4 text-slate-800">
            
            {/* Admin Header */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-100 pb-4 sm:pb-5">
              <div className="flex items-center space-x-3 text-slate-900">
                <div className="p-2.5 bg-orange-600 rounded-xl text-white shadow-lg shadow-orange-600/25 shrink-0">
                  <Lock className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.5]" />
                </div>
                <div>
                  <h2 className="text-base sm:text-xl font-black tracking-tight text-slate-900 flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <span>PAINEL ADMINISTRATIVO OCULTO</span>
                    <span className="px-1.5 py-0.5 bg-red-50 text-red-600 text-[8px] sm:text-[9px] rounded font-black border border-red-100 uppercase tracking-wider">
                      Acesso Restrito
                    </span>
                  </h2>
                  <p className="text-[9px] sm:text-[10px] text-slate-400 tracking-wider font-semibold uppercase">
                    Gerenciador Completo do Banco de Dados B2B (CRUD)
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 w-full lg:flex lg:items-center lg:space-x-3 lg:w-auto">
                <button
                  onClick={handleResetDatabase}
                  className="px-3 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-700 font-bold text-xs rounded-xl border border-red-200 transition-colors flex items-center justify-center space-x-2"
                  title="Restaura os 100 produtos originais no banco de dados"
                >
                  <RefreshCw className="w-4 h-4 shrink-0" />
                  <span>Restaurar Catálogo</span>
                </button>
                <button 
                  onClick={() => {
                    setIsAdminOpen(false);
                    setAdminSearchTerm('');
                  }}
                  className="px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl border border-slate-200 transition-colors flex items-center justify-center space-x-2"
                >
                  <LogOut className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>Sair do Painel</span>
                </button>
              </div>
            </div>

            {/* Admin Search Bar & Status info */}
            <div className="bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-200/80 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 sm:gap-4">
              <div className="relative flex-1">
                <input 
                  type="text"
                  placeholder="Filtrar por código ou descrição do pneu..."
                  value={adminSearchTerm}
                  onChange={(e) => setAdminSearchTerm(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-orange-500 transition-all font-semibold"
                />
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                {adminSearchTerm && (
                  <button 
                    onClick={() => setAdminSearchTerm('')}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              
              <div className="grid grid-cols-2 gap-3 text-center sm:flex sm:items-center sm:justify-between sm:gap-6 bg-white p-2.5 sm:p-3 rounded-lg border border-slate-200 px-4 shadow-sm text-xs text-slate-500">
                <div className="text-left sm:text-center">
                  <span className="text-[10px] text-slate-400 block sm:inline uppercase font-bold sm:normal-case sm:font-normal">Estoque Geral: </span>
                  <span className="text-emerald-600 font-bold">{products.reduce((acc, p) => acc + p.estoque, 0)} un</span>
                </div>
                <div className="hidden sm:block w-px h-4 bg-slate-200"></div>
                <div className="text-right sm:text-center">
                  <span className="text-[10px] text-slate-400 block sm:inline uppercase font-bold sm:normal-case sm:font-normal">Medidas: </span>
                  <span className="text-slate-900 font-bold">{products.length} itens</span>
                </div>
              </div>
            </div>

            {/* Admin Products Table (Desktop) & Cards (Mobile) */}
            <div className="space-y-4">
              
              {/* Desktop view */}
              <div className="hidden md:block bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 tracking-wider uppercase">
                        <th className="py-3 px-4 text-center w-12">ID</th>
                        <th className="py-3 px-4 w-28">Código</th>
                        <th className="py-3 px-4">Descrição do Produto</th>
                        <th className="py-3 px-4 text-center w-24">Aro</th>
                        <th className="py-3 px-4 text-center w-28">Medida</th>
                        <th className="py-3 px-4 text-right w-32">Preço Dist. (R$)</th>
                        <th className="py-3 px-4 text-right w-32">Sugestão Final (R$)</th>
                        <th className="py-3 px-4 text-center w-24">Estoque</th>
                        <th className="py-3 px-4 text-center w-28">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                      {adminFilteredProducts.map((product) => {
                        const aro = extractAro(product.codigo);
                        const medida = extractMedida(product.codigo);
                        
                        return (
                          <tr key={product.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="py-2.5 px-4 text-center font-mono text-slate-400">{product.id}</td>
                            <td className="py-2.5 px-4 font-mono font-bold text-slate-900">{product.codigo}</td>
                            <td className="py-2.5 px-4 font-medium text-slate-600">{product.descricao}</td>
                            <td className="py-2.5 px-4 text-center text-slate-600 font-bold">{aro}</td>
                            <td className="py-2.5 px-4 text-center text-slate-600 font-mono">{medida}</td>
                            <td className="py-2.5 px-4 text-right font-mono text-orange-600 font-bold">{formatCurrency(product.distribuicao)}</td>
                            <td className="py-2.5 px-4 text-right font-mono text-slate-500">{formatCurrency(product.sugFinal)}</td>
                            <td className="py-2.5 px-4 text-center">
                              <span className={`px-2 py-0.5 rounded font-black ${
                                product.estoque === 0 ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-slate-50 text-emerald-600 border border-slate-150'
                              }`}>
                                {product.estoque} un
                              </span>
                            </td>
                            <td className="py-2.5 px-4 text-center">
                              <button
                                onClick={() => startEditProduct(product)}
                                className="px-2.5 py-1 bg-white hover:bg-orange-600 text-slate-700 hover:text-white font-bold rounded-lg border border-slate-200 hover:border-orange-500 transition-all flex items-center space-x-1 mx-auto"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Editar</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile Card List view */}
              <div className="grid grid-cols-1 gap-3 md:hidden">
                {adminFilteredProducts.map((product) => {
                  const aro = extractAro(product.codigo);
                  const medida = extractMedida(product.codigo);
                  return (
                    <div 
                      key={product.id} 
                      className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col justify-between hover:border-orange-500/45 transition-all"
                    >
                      <div className="space-y-2.5">
                        {/* ID, Code & Stock Badge */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <span className="text-[10px] font-mono text-slate-400 font-semibold bg-slate-50 px-1.5 py-0.5 rounded border border-slate-150">
                              ID #{product.id}
                            </span>
                            <span className="text-xs font-mono font-black text-slate-900 bg-orange-50 text-orange-800 px-2 py-0.5 rounded border border-orange-100/50">
                              {product.codigo}
                            </span>
                          </div>
                          
                          <span className={`text-[11px] px-2 py-0.5 rounded font-black ${
                            product.estoque === 0 
                              ? 'bg-red-50 text-red-600 border border-red-100' 
                              : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                          }`}>
                            Estoque: {product.estoque} un
                          </span>
                        </div>

                        {/* Description */}
                        <p className="text-xs font-bold text-slate-800 leading-snug">
                          {product.descricao}
                        </p>

                        {/* Details Grid */}
                        <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-150 text-[11px]">
                          <div>
                            <span className="text-[9px] text-slate-400 block uppercase font-bold">Aro / Medida</span>
                            <span className="text-slate-800 font-extrabold font-mono">
                              Aro {aro} • {medida}
                            </span>
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-400 block uppercase font-bold">Preço Distribuidora</span>
                            <span className="text-orange-600 font-black font-mono">
                              {formatCurrency(product.distribuicao)}
                            </span>
                          </div>
                          <div className="col-span-2 pt-1 border-t border-slate-200 flex justify-between">
                            <span className="text-[9px] text-slate-400 uppercase font-bold">Sugestão ao Cliente Final</span>
                            <span className="text-slate-500 font-extrabold font-mono">
                              {formatCurrency(product.sugFinal)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Edit button */}
                      <button
                        onClick={() => startEditProduct(product)}
                        className="mt-3 w-full py-2.5 bg-slate-100 hover:bg-orange-600 text-slate-700 hover:text-white font-bold text-xs rounded-xl border border-slate-200/80 hover:border-orange-500 transition-all flex items-center justify-center space-x-1.5 shadow-sm active:scale-95"
                      >
                        <Edit3 className="w-4 h-4" />
                        <span>Editar Dados do Pneu</span>
                      </button>
                    </div>
                  );
                })}
                {adminFilteredProducts.length === 0 && (
                  <div className="text-center py-8 text-slate-400 font-medium text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    Nenhum produto encontrado com o filtro atual.
                  </div>
                )}
              </div>

            </div>

            {/* Admin Footer action */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-3 border-t border-slate-100">
              <span className="text-[11px] text-slate-400 font-semibold text-center sm:text-left leading-normal">
                Sempre salve as alterações antes de sair para garantir a sincronização com o banco de dados.
              </span>
              <button 
                onClick={() => {
                  setIsAdminOpen(false);
                  setAdminSearchTerm('');
                }}
                className="w-full sm:w-auto px-6 py-2.5 bg-orange-600 hover:bg-orange-500 text-white font-extrabold text-xs rounded-xl shadow-lg shadow-orange-600/15 text-center transition-all active:scale-95 shrink-0"
              >
                Voltar ao Catálogo do Cliente
              </button>
            </div>

          </div>
        </div>
      )}


      {/* EDITING PRODUCT MODAL (INNER CRUD MODAL) */}
      {editingProduct && (
        <div id="edit-modal-backdrop" className="fixed inset-0 z-[60] bg-slate-950/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div id="edit-modal" className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative overflow-hidden text-slate-800">
            
            {/* Top Close */}
            <button 
              onClick={() => setEditingProduct(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 bg-slate-50 p-1.5 rounded-lg border border-slate-200"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header */}
            <div className="flex items-center space-x-2.5 text-slate-900 mb-5">
              <div className="p-2 bg-orange-600/10 rounded-xl text-orange-600 border border-orange-500/20">
                <Edit3 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-slate-900">Editar Produto B2B</h3>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Alterar dados no Banco de Dados (ID #{editingProduct.id})</p>
              </div>
            </div>

            <form onSubmit={handleSaveAdminProduct} className="space-y-4">
              
              {/* Product Code */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Código do Pneu</label>
                <input 
                  type="text"
                  required
                  value={editingProduct.codigo}
                  onChange={(e) => setEditingProduct({ ...editingProduct, codigo: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-sm text-slate-900 font-mono focus:outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
                />
              </div>

              {/* Product Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Descrição Completa</label>
                <input 
                  type="text"
                  required
                  value={editingProduct.descricao}
                  onChange={(e) => setEditingProduct({ ...editingProduct, descricao: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-sm text-slate-900 font-medium focus:outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                
                {/* Stock (For Reposition) */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Estoque (Qtd)</label>
                  <input 
                    type="number"
                    min="0"
                    required
                    value={editingProduct.estoque}
                    onChange={(e) => setEditingProduct({ ...editingProduct, estoque: parseInt(e.target.value) || 0 })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-sm text-slate-900 font-bold focus:outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
                  />
                </div>

                {/* Price Distribution */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Preço Dist. (R$)</label>
                  <input 
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={editingProduct.distribuicao}
                    onChange={(e) => setEditingProduct({ ...editingProduct, distribuicao: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-sm text-slate-900 font-bold focus:outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
                  />
                </div>

                {/* Suggested Retail Price */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Sugestão Final (R$)</label>
                  <input 
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={editingProduct.sugFinal}
                    onChange={(e) => setEditingProduct({ ...editingProduct, sugFinal: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-sm text-slate-900 font-bold focus:outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
                  />
                </div>

              </div>

              {/* Dynamic properties preview */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">Visualização de Filtros Automáticos</span>
                <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
                  <div>
                    <span className="text-[9px] text-slate-400 block">MODELO EXTRAÍDO</span>
                    <span className="font-extrabold text-orange-600">{extractModelo(editingProduct.codigo, editingProduct.descricao)}</span>
                  </div>
                  <div className="border-l border-slate-200">
                    <span className="text-[9px] text-slate-400 block">ARO EXTRAÍDO</span>
                    <span className="font-extrabold text-slate-800">{extractAro(editingProduct.codigo)}</span>
                  </div>
                  <div className="border-l border-slate-200">
                    <span className="text-[9px] text-slate-400 block">MEDIDA EXTRAÍDA</span>
                    <span className="font-mono text-slate-700 font-extrabold">{extractMedida(editingProduct.codigo)}</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingAdmin}
                  className="flex-1 py-3 bg-orange-600 hover:bg-orange-500 text-white text-xs font-extrabold rounded-xl shadow-lg shadow-orange-600/10 active:scale-95 transition-all flex items-center justify-center space-x-1"
                >
                  {isSavingAdmin ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Gravando...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>Salvar Alterações</span>
                    </>
                  )}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
