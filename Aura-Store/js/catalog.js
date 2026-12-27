/**
 * Aura Store — Unified Category & Product Catalog (20 Complete Categories)
 * Single source of truth used by index.html, categories.html, product.html,
 * search.html, cart.html, and account.html.
 *
 * Note on pricing & reviews:
 * - All prices are formatted in Indian Rupees (INR / ₹).
 * - Demo/indicative catalog entries are clearly labeled where applicable.
 */

window.AURA_CATEGORIES = [
  { id: "smartphones", num: "01", name: "Smartphones & Accessories", icon: "📱", desc: "Flagship 5G phones from Apple, Samsung, Google, OnePlus & Motorola." },
  { id: "laptops", num: "02", name: "Laptops & Computers", icon: "💻", desc: "Ultrabooks, creator machines & gaming laptops from Apple, Lenovo & ASUS." },
  { id: "tablets", num: "03", name: "Tablets & iPads", icon: "📲", desc: "Pro-grade displays for sketching, study and portable productivity." },
  { id: "wearables", num: "04", name: "Smartwatches & Wearables", icon: "⌚", desc: "Titanium sports watches, GPS trackers & daily health companions." },
  { id: "audio", num: "05", name: "Headphones & Audio", icon: "🎧", desc: "Studio ANC headphones, wireless earbuds & waterproof speakers." },
  { id: "cameras", num: "06", name: "Cameras & Photography", icon: "📷", desc: "Mirrorless bodies, prime lenses & creator capture gear." },
  { id: "gaming", num: "07", name: "Gaming Consoles & Gear", icon: "🎮", desc: "Next-gen consoles, pro controllers & low-latency accessories." },
  { id: "tvs", num: "08", name: "Televisions & Monitors", icon: "🖥️", desc: "4K OLED & Crystal UHD displays for cinema and desk setups." },
  { id: "fashion", num: "09", name: "Fashion & Clothing", icon: "👕", desc: "Men's & women's tees, shirts, jeans, jackets, hoodies & athleisure." },
  { id: "footwear", num: "10", name: "Footwear", icon: "👟", desc: "Running shoes, sneakers, casual, formal shoes, sandals & slippers." },
  { id: "bags", num: "11", name: "Bags & Accessories", icon: "🎒", desc: "Laptop backpacks, sleeves, luggage, wallets, belts & sunglasses." },
  { id: "beauty", num: "12", name: "Beauty & Skincare", icon: "✨", desc: "Cleansers, moisturisers, SPF, serums & kits from Cetaphil, CeraVe, Minimalist & more." },
  { id: "appliances", num: "13", name: "Home Appliances", icon: "🏠", desc: "Air purifiers, robot vacuums, ACs, refrigerators, washing machines & smart lights." },
  { id: "furniture", num: "14", name: "Furniture & Decor", icon: "🪑", desc: "Ergonomic chairs, standing desks, lamps, sofas, shelves & storage." },
  { id: "kitchen", num: "15", name: "Kitchen Appliances", icon: "☕", desc: "Espresso machines, air fryers, electric kettles & countertop essentials." },
  { id: "sports", num: "16", name: "Sports & Fitness", icon: "🏋️", desc: "Dumbbells, yoga mats, resistance bands, treadmills & recovery gear." },
  { id: "books", num: "17", name: "Books & Stationery", icon: "📚", desc: "Programming, CS, fiction, business, design books, notebooks & pens." },
  { id: "toys", num: "18", name: "Toys & Gaming", icon: "🎲", desc: "PlayStation & Xbox accessories, keyboards, mice, board games & building toys." },
  { id: "auto", num: "19", name: "Automotive Accessories", icon: "🚗", desc: "Dash cams, MagSafe mounts, car chargers, inflators & cleaning kits." },
  { id: "personal-care", num: "20", name: "Personal Care", icon: "🪒", desc: "Electric trimmers, shavers, toothbrushes, hair dryers & grooming kits." }
];

function makeArt(bg1, bg2, icon, label, sub) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect width="480" height="360" rx="28" fill="url(#g)"/>
    <circle cx="395" cy="70" r="85" fill="#ffffff" opacity="0.26"/>
    <circle cx="70" cy="300" r="105" fill="#ffffff" opacity="0.22"/>
    <rect x="44" y="42" width="392" height="276" rx="22" fill="#ffffff" fill-opacity="0.72" stroke="#ffffff" stroke-opacity="0.9" stroke-width="2"/>
    <text x="240" y="168" font-size="78" text-anchor="middle" dominant-baseline="central">${icon}</text>
    <text x="240" y="242" font-family="-apple-system,Segoe UI,Inter,sans-serif" font-size="22" font-weight="700" fill="#0f172a" text-anchor="middle">${label}</text>
    <text x="240" y="272" font-family="-apple-system,Segoe UI,Inter,sans-serif" font-size="14" font-weight="500" fill="#475569" text-anchor="middle">${sub}</text>
  </svg>`;
  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
}

window.AURA_PRODUCTS = [
  /* 01. Smartphones & Accessories */
  {
    id: "iphone-17-pro",
    category: "smartphones",
    brand: "Apple",
    name: "Apple iPhone 17 Pro (256GB)",
    desc: "Grade 5 Titanium, A19 Pro silicon, 6.3\" ProMotion OLED, 5x telephoto.",
    price: 126990,
    mrp: 134900,
    stock: "In Stock",
    delivery: "Free 24–48hr express delivery",
    warranty: "1-year Apple India limited warranty",
    image: "assets/images/iphone-16-pro.jpg",
    gallery: ["assets/images/iphone-16-pro.jpg"],
    variants: ["256GB", "512GB", "1TB"],
    colors: ["#b8b2a6", "#1e293b", "#f1f5f9", "#c4a482"],
    specs: { Display: "6.3\" Super Retina XDR 120Hz", Chip: "Apple A19 Pro", Camera: "48MP Fusion + 5x Telephoto", Build: "Grade 5 Titanium, IP68" },
    rating: 4.9,
    featured: "trending"
  },
  {
    id: "galaxy-s25-ultra",
    category: "smartphones",
    brand: "Samsung",
    name: "Samsung Galaxy S25 Ultra (256GB)",
    desc: "200MP ProVisual quad camera, built-in S Pen, Galaxy AI, 6.9\" AMOLED 2X.",
    price: 126999,
    mrp: 139999,
    stock: "In Stock",
    delivery: "Free 24–48hr express delivery",
    warranty: "1-year Samsung India warranty",
    image: "assets/images/galaxy-s25-ultra.jpg",
    gallery: ["assets/images/galaxy-s25-ultra.jpg"],
    variants: ["256GB", "512GB", "1TB"],
    colors: ["#94a3b8", "#0f172a", "#cbd5e1"],
    specs: { Display: "6.9\" QHD+ Dynamic AMOLED 2X", Camera: "200MP Quad + S Pen", Battery: "5000mAh Fast Charge", Frame: "Titanium" },
    rating: 4.8,
    featured: "trending"
  },
  {
    id: "pixel-9-pro",
    category: "smartphones",
    brand: "Google",
    name: "Google Pixel 9 Pro (256GB)",
    desc: "Tensor G4, Porcelain matte glass, Super Actua OLED, pro triple camera.",
    price: 98999,
    mrp: 109999,
    stock: "In Stock",
    delivery: "Free express delivery",
    warranty: "1-year Google India warranty",
    image: "assets/images/pixel-9-pro.jpg",
    gallery: ["assets/images/pixel-9-pro.jpg"],
    variants: ["128GB", "256GB"],
    colors: ["#f1f5f9", "#64748b", "#0f172a"],
    specs: { Display: "6.3\" Super Actua OLED", Chip: "Google Tensor G4", Camera: "50MP + 48MP Telephoto", OS: "Android with 7 yrs updates" },
    rating: 4.8,
    featured: "recommended"
  },
  {
    id: "iphone-17",
    category: "smartphones",
    brand: "Apple",
    name: "Apple iPhone 17 (128GB)",
    desc: "6.1\" OLED, 48MP Dual Fusion camera, Dynamic Island & USB-C.",
    price: 79900,
    mrp: 86900,
    stock: "In Stock",
    delivery: "Free 24–48hr delivery",
    warranty: "1-year Apple India warranty",
    image: "assets/images/iphone-16-pro.jpg",
    gallery: ["assets/images/iphone-16-pro.jpg"],
    variants: ["128GB", "256GB"],
    colors: ["#0f172a", "#e2e8f0", "#38bdf8"],
    specs: { Display: "6.1\" Super Retina XDR", Storage: "128GB", Port: "USB-C", Rating: "IP68" },
    rating: 4.8
  },
  {
    id: "oneplus-13",
    category: "smartphones",
    brand: "OnePlus",
    name: "OnePlus 13 5G (12GB / 256GB)",
    desc: "Flagship Snapdragon processor, Hasselblad triple camera, 100W SuperVOOC.",
    price: 69999,
    mrp: 74999,
    stock: "In Stock",
    delivery: "Free express delivery",
    warranty: "1-year OnePlus India warranty",
    image: makeArt("#fee2e2", "#e0e7ff", "📱", "OnePlus 13 5G", "Hasselblad Camera • 100W"),
    variants: ["12GB/256GB", "16GB/512GB"],
    colors: ["#1e293b", "#dbeafe"],
    specs: { RAM: "12GB", Storage: "256GB", Charging: "100W Fast Charge", Camera: "Hasselblad Tuned" },
    rating: 4.7
  },
  {
    id: "motorola-edge-60-pro",
    category: "smartphones",
    brand: "Motorola",
    name: "Motorola Edge 60 Pro (256GB)",
    desc: "Quad-curved pOLED 144Hz display, vegan leather back, IP68 protection.",
    price: 34999,
    mrp: 39999,
    stock: "In Stock",
    delivery: "Free delivery in 2 days",
    warranty: "1-year Motorola India warranty",
    image: makeArt("#dbeafe", "#ede9fe", "📱", "Motorola Edge 60 Pro", "144Hz pOLED • IP68"),
    variants: ["8GB/256GB", "12GB/256GB"],
    colors: ["#334155", "#0ea5e9"],
    specs: { Display: "6.7\" pOLED 144Hz", Storage: "256GB", Protection: "IP68", Finish: "Vegan Leather" },
    rating: 4.5
  },

  /* 02. Laptops & Computers */
  {
    id: "macbook-air-m4",
    category: "laptops",
    brand: "Apple",
    name: "Apple MacBook Air 13\" M4 (16GB/256GB)",
    desc: "Apple M4 silicon, 16GB unified memory, Liquid Retina, silent fanless design.",
    price: 89910,
    mrp: 99900,
    stock: "In Stock",
    delivery: "Free 24–48hr express delivery",
    warranty: "1-year Apple India warranty",
    image: "assets/images/macbook-pro-m4.jpg",
    gallery: ["assets/images/macbook-pro-m4.jpg"],
    variants: ["16GB/256GB", "16GB/512GB"],
    colors: ["#0f172a", "#e2e8f0", "#cbd5e1"],
    specs: { Chip: "Apple M4", Memory: "16GB Unified", Storage: "256GB SSD", Battery: "Up to 18 hours" },
    rating: 4.9,
    featured: "trending"
  },
  {
    id: "lenovo-ideapad-slim-5",
    category: "laptops",
    brand: "Lenovo",
    name: "Lenovo IdeaPad Slim 5 (16GB/512GB)",
    desc: "Thin metal laptop built for coding, coursework & everyday productivity.",
    price: 61990,
    mrp: 71990,
    stock: "In Stock",
    delivery: "Free delivery in 2–3 days",
    warranty: "1-year Lenovo India onsite warranty",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Lenovo_IdeaPad_320.jpg?width=800",
    variants: ["16GB/512GB", "16GB/1TB"],
    colors: ["#64748b", "#0f172a"],
    specs: { RAM: "16GB", Storage: "512GB NVMe SSD", Display: "15.6\" FHD IPS", Weight: "1.65 kg" },
    rating: 4.5
  },
  {
    id: "lenovo-loq-gaming",
    category: "laptops",
    brand: "Lenovo",
    name: "Lenovo LOQ 15 Gaming Laptop (16GB/512GB)",
    desc: "144Hz FHD display, dedicated RTX graphics & dual-fan thermal system.",
    price: 82990,
    mrp: 99990,
    stock: "In Stock",
    delivery: "Free delivery in 2 days",
    warranty: "1-year Lenovo onsite warranty",
    image: makeArt("#e0e7ff", "#cffafe", "💻", "Lenovo LOQ 15", "144Hz Gaming • RTX Series"),
    variants: ["16GB/512GB"],
    colors: ["#334155"],
    specs: { Display: "15.6\" FHD 144Hz", RAM: "16GB DDR5", Storage: "512GB SSD", Cooling: "Hyperchamber Dual-Fan" },
    rating: 4.6
  },
  {
    id: "asus-rog-zephyrus",
    category: "laptops",
    brand: "ASUS",
    name: "ASUS ROG Zephyrus OLED (16GB/1TB)",
    desc: "Ultra-slim CNC aluminum gaming & creator laptop with vibrant OLED screen.",
    price: 159990,
    mrp: 179990,
    stock: "In Stock",
    delivery: "Insured express courier",
    warranty: "1-year ASUS India warranty",
    image: makeArt("#f3e8ff", "#dbeafe", "💻", "ASUS ROG Zephyrus", "OLED Gaming • 1TB SSD"),
    variants: ["16GB/1TB", "32GB/1TB"],
    colors: ["#1e293b", "#e2e8f0"],
    specs: { Display: "OLED High-Refresh", Memory: "16GB", Storage: "1TB NVMe", Chassis: "Aluminum" },
    rating: 4.8
  },

  /* 03. Tablets & iPads */
  {
    id: "ipad-air-m3",
    category: "tablets",
    brand: "Apple",
    name: "Apple iPad Air 11\" M3 (128GB)",
    desc: "Liquid Retina display, Apple M3 chip & Apple Pencil Pro compatibility.",
    price: 53990,
    mrp: 59900,
    stock: "In Stock",
    delivery: "Free 24–48hr delivery",
    warranty: "1-year Apple India warranty",
    image: "assets/images/ipad-pro-m4.jpg",
    variants: ["128GB", "256GB"],
    colors: ["#64748b", "#e2e8f0", "#dbeafe"],
    specs: { Display: "11\" Liquid Retina", Chip: "Apple M3", Storage: "128GB", Stylus: "Pencil Pro ready" },
    rating: 4.9
  },
  {
    id: "galaxy-tab-s10-plus",
    category: "tablets",
    brand: "Samsung",
    name: "Samsung Galaxy Tab S10+ (256GB)",
    desc: "12.4\" Dynamic AMOLED 2X anti-reflection display with IP68 S Pen.",
    price: 78999,
    mrp: 90999,
    stock: "In Stock",
    delivery: "Free 24–48hr delivery",
    warranty: "1-year Samsung India warranty",
    image: "assets/images/galaxy-tab-s10-plus.jpg",
    variants: ["256GB Wi-Fi", "256GB 5G"],
    colors: ["#94a3b8", "#334155"],
    specs: { Display: "12.4\" AMOLED 2X", Storage: "256GB", Stylus: "S Pen in box", Battery: "10,090mAh" },
    rating: 4.8,
    featured: "recommended"
  },

  /* 04. Smartwatches & Wearables */
  {
    id: "apple-watch-ultra-2",
    category: "wearables",
    brand: "Apple",
    name: "Apple Watch Ultra 2 (49mm Titanium)",
    desc: "Rugged titanium case, 3000-nit display, dual-frequency GPS, 100m water resistant.",
    price: 82990,
    mrp: 89900,
    stock: "In Stock",
    delivery: "Free express delivery",
    warranty: "1-year Apple India warranty",
    image: "assets/images/apple-watch-ultra-2.jpg",
    variants: ["Alpine Loop", "Trail Loop", "Ocean Band"],
    colors: ["#b8b2a6", "#0f172a"],
    specs: { Case: "49mm Titanium", Brightness: "3000 nits", GPS: "Dual-frequency L1+L5", Battery: "Up to 36–72 hrs" },
    rating: 4.9
  },
  {
    id: "galaxy-watch-ultra",
    category: "wearables",
    brand: "Samsung",
    name: "Samsung Galaxy Watch Ultra (47mm LTE)",
    desc: "Cushion titanium frame, 10ATM, BioActive health sensor & 100-hr power save.",
    price: 47999,
    mrp: 59999,
    stock: "In Stock",
    delivery: "Free express delivery",
    warranty: "1-year Samsung India warranty",
    image: "assets/images/galaxy-watch-ultra.jpg",
    variants: ["47mm LTE"],
    colors: ["#f97316", "#334155"],
    specs: { Case: "47mm Titanium", Connectivity: "LTE + GPS", Battery: "100-hr Power Save", Water: "10ATM" },
    rating: 4.7,
    featured: "deals"
  },

  /* 05. Headphones & Audio */
  {
    id: "sony-wh1000xm5",
    category: "audio",
    brand: "Sony",
    name: "Sony WH-1000XM5 Wireless ANC",
    desc: "8-mic Auto NC Optimizer, LDAC Hi-Res Audio & 30-hour battery life.",
    price: 26990,
    mrp: 34990,
    stock: "In Stock",
    delivery: "Free 24–48hr delivery",
    warranty: "1-year Sony India warranty",
    image: "assets/images/sony-wh1000xm5.jpg",
    variants: ["Black", "Platinum Silver"],
    colors: ["#0f172a", "#d6d3d1"],
    specs: { ANC: "8-Mic Auto Optimizer", Codec: "LDAC, AAC, SBC", Battery: "30 hours", Charging: "3 min = 3 hrs" },
    rating: 4.8,
    featured: "trending"
  },
  {
    id: "airpods-pro-2",
    category: "audio",
    brand: "Apple",
    name: "Apple AirPods Pro (2nd Gen, USB-C)",
    desc: "Apple H2 chip, Adaptive Audio, Spatial Audio & USB-C MagSafe case.",
    price: 18990,
    mrp: 24900,
    stock: "In Stock",
    delivery: "Free 24-hr delivery",
    warranty: "1-year Apple India warranty",
    image: "assets/images/airpods-pro.jpg",
    variants: ["USB-C MagSafe"],
    colors: ["#f8fafc"],
    specs: { Chip: "Apple H2", ANC: "2x Active Noise Cancellation", Case: "USB-C MagSafe", Rating: "IP54" },
    rating: 4.8,
    featured: "deals"
  },
  {
    id: "jbl-charge-5",
    category: "audio",
    brand: "JBL",
    name: "JBL Charge 5 Portable Bluetooth Speaker",
    desc: "IP67 waterproof & dustproof speaker with built-in powerbank & 20-hr playtime.",
    price: 14999,
    mrp: 18999,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "1-year JBL India warranty",
    image: "assets/images/jbl-speaker.jpg",
    variants: ["Black", "Squad", "Blue"],
    colors: ["#0f172a", "#2563eb"],
    specs: { Battery: "20 hours", Rating: "IP67 Waterproof", Feature: "Built-in Powerbank", Bluetooth: "5.1" },
    rating: 4.7,
    featured: "deals"
  },
  {
    id: "samsung-galaxy-buds3-pro",
    category: "audio",
    brand: "Samsung",
    name: "Samsung Galaxy Buds3 Pro",
    desc: "Dual-driver Hi-Fi audio, Adaptive ANC & real-time Galaxy AI interpreter.",
    price: 17999,
    mrp: 19999,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "1-year Samsung India warranty",
    image: makeArt("#e2e8f0", "#dbeafe", "🎧", "Galaxy Buds3 Pro", "Dual-Driver • Adaptive ANC"),
    variants: ["Silver", "White"],
    colors: ["#94a3b8", "#f8fafc"],
    specs: { Drivers: "Dual-way Hi-Fi", ANC: "Adaptive", Rating: "IP57", Mic: "Voice Isolation" },
    rating: 4.6
  },

  /* 06. Cameras & Photography */
  {
    id: "sony-alpha-a7-iv",
    category: "cameras",
    brand: "Sony",
    name: "Sony Alpha A7 IV Mirrorless Camera",
    desc: "33MP full-frame Exmor R sensor, 4K 60p 10-bit video & real-time Eye AF.",
    price: 214990,
    mrp: 242990,
    stock: "In Stock",
    delivery: "Insured express courier",
    warranty: "2-year Sony India warranty",
    image: "assets/images/sony-alpha-camera.jpg",
    variants: ["Body Only", "With 28-70mm Kit"],
    colors: ["#0f172a"],
    specs: { Sensor: "33MP Full-Frame", Video: "4K 60p 10-bit 4:2:2", AF: "759-point Phase Detection", Mount: "Sony E-Mount" },
    rating: 4.9,
    featured: "recommended"
  },

  /* 07. Gaming Consoles & Accessories */
  {
    id: "sony-ps5-disc",
    category: "gaming",
    brand: "Sony",
    name: "PlayStation 5 Console (Disc Edition, 1TB)",
    desc: "Ultra-high-speed SSD, ray tracing, 4K 120Hz gaming & DualSense controller.",
    price: 49990,
    mrp: 54990,
    stock: "In Stock",
    delivery: "Free express delivery",
    warranty: "1-year Sony India warranty",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/PlayStation_5_and_DualSense.jpg?width=800",
    variants: ["Disc Edition 1TB", "Digital Edition"],
    colors: ["#f8fafc"],
    specs: { Storage: "1TB NVMe SSD", Output: "4K up to 120Hz", Audio: "Tempest 3D AudioTech", Included: "DualSense Wireless" },
    rating: 4.9,
    featured: "recommended"
  },
  {
    id: "dualsense-edge",
    category: "gaming",
    brand: "Sony",
    name: "Sony DualSense Edge Wireless Controller",
    desc: "Customizable pro controller with remappable back buttons & stick modules.",
    price: 18990,
    mrp: 19990,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "1-year Sony India warranty",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/DualSense_Edge_Controller.jpg?width=800",
    variants: ["Standard"],
    colors: ["#f8fafc"],
    specs: { Connectivity: "Wireless / USB-C", Features: "Back Paddles, Trigger Locks", Case: "Carrying case included" },
    rating: 4.7
  },

  /* 08. Televisions & Monitors */
  {
    id: "samsung-55-4k-tv",
    category: "tvs",
    brand: "Samsung",
    name: "Samsung 55\" Crystal 4K UHD Smart TV",
    desc: "PurColor HDR10+ display, AirSlim design, Tizen OS & Object Tracking Sound.",
    price: 46990,
    mrp: 59990,
    stock: "In Stock",
    delivery: "Scheduled wall-mount delivery",
    warranty: "1-year comprehensive warranty",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Samsung_TV.jpg?width=800",
    variants: ["43 inch", "55 inch", "65 inch"],
    colors: ["#0f172a"],
    specs: { Size: "55 inch (138 cm)", Resolution: "4K UHD (3840x2160)", HDR: "HDR10+", Audio: "20W Q-Symphony" },
    rating: 4.6
  },

  /* 09. Fashion & Clothing */
  {
    id: "nike-dri-fit-tee",
    category: "fashion",
    brand: "Nike",
    name: "Nike Dri-FIT Men's Training T-Shirt",
    desc: "Sweat-wicking breathable jersey tee for gym sessions and daily casual wear.",
    price: 1495,
    mrp: 1795,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "30-day size exchange",
    image: makeArt("#dbeafe", "#e2e8f0", "👕", "Nike Dri-FIT Tee", "Men's Sportswear • Breathable"),
    variants: ["S", "M", "L", "XL"],
    colors: ["#0f172a", "#f8fafc", "#64748b"],
    specs: { Fabric: "100% Recycled Polyester", Fit: "Standard", Care: "Machine Wash" },
    rating: 4.6
  },
  {
    id: "adidas-essentials-hoodie",
    category: "fashion",
    brand: "Adidas",
    name: "Adidas Essentials Fleece Hoodie",
    desc: "Soft brushed cotton-blend pullover hoodie for athleisure and layering.",
    price: 3499,
    mrp: 4599,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "30-day size exchange",
    image: makeArt("#e0e7ff", "#f1f5f9", "🧥", "Adidas Fleece Hoodie", "Athleisure • Unisex Fit"),
    variants: ["S", "M", "L", "XL"],
    colors: ["#1e293b", "#cbd5e1"],
    specs: { Fabric: "Cotton Fleece Blend", Fit: "Regular", Pockets: "Kangaroo Pocket" },
    rating: 4.7
  },
  {
    id: "levis-511-slim-jeans",
    category: "fashion",
    brand: "Levi's",
    name: "Levi's 511 Slim Fit Stretch Jeans",
    desc: "Classic dark-indigo stretch denim engineered for everyday comfort.",
    price: 2799,
    mrp: 3999,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "30-day return/exchange",
    image: makeArt("#dbeafe", "#c7d2fe", "👖", "Levi's 511 Slim Jeans", "Stretch Denim • Casual Wear"),
    variants: ["30", "32", "34", "36"],
    colors: ["#1e3a8a", "#0f172a"],
    specs: { Fit: "Slim", Material: "Cotton Elastane", Wash: "Dark Indigo" },
    rating: 4.5
  },
  {
    id: "van-heusen-formal-shirt",
    category: "fashion",
    brand: "Van Heusen",
    name: "Van Heusen Crisp Cotton Formal Shirt",
    desc: "Wrinkle-resistant tailored office shirt in breathable combed cotton.",
    price: 1899,
    mrp: 2499,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "30-day exchange",
    image: makeArt("#f1f5f9", "#e0f2fe", "👔", "Formal Cotton Shirt", "Tailored Fit • Office Wear"),
    variants: ["38", "40", "42", "44"],
    colors: ["#f8fafc", "#bae6fd"],
    specs: { Fabric: "100% Cotton", Collar: "Spread", Fit: "Slim Formal" },
    rating: 4.5
  },

  /* 10. Footwear */
  {
    id: "nike-pegasus-41",
    category: "footwear",
    brand: "Nike",
    name: "Nike Air Zoom Pegasus 41 Running Shoes",
    desc: "Responsive ReactX foam & dual Air Zoom units for daily road runs.",
    price: 11895,
    mrp: 11895,
    stock: "In Stock",
    delivery: "Free express delivery",
    warranty: "30-day size exchange",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Running_shoes.jpg?width=800",
    variants: ["UK 7", "UK 8", "UK 9", "UK 10"],
    colors: ["#0f172a", "#f8fafc", "#2563eb"],
    specs: { Midsole: "ReactX Foam", Cushion: "Dual Air Zoom", Surface: "Road Running" },
    rating: 4.8
  },
  {
    id: "adidas-ultraboost-5",
    category: "footwear",
    brand: "Adidas",
    name: "Adidas Ultraboost 5 Sneakers",
    desc: "Light BOOST energy return with adaptive Primeknit upper & Continental grip.",
    price: 16999,
    mrp: 17999,
    stock: "In Stock",
    delivery: "Free express delivery",
    warranty: "30-day size exchange",
    image: makeArt("#f3e8ff", "#e2e8f0", "👟", "Adidas Ultraboost 5", "Light BOOST • Primeknit"),
    variants: ["UK 7", "UK 8", "UK 9", "UK 10"],
    colors: ["#0f172a", "#e2e8f0"],
    specs: { Midsole: "Light BOOST", Upper: "Primeknit", Outsole: "Continental Rubber" },
    rating: 4.8
  },
  {
    id: "puma-casual-sneakers",
    category: "footwear",
    brand: "Puma",
    name: "Puma Smash V2 Leather Casual Sneakers",
    desc: "Clean low-top court silhouette with SoftFoam+ step-in comfort.",
    price: 2999,
    mrp: 4999,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "30-day size exchange",
    image: makeArt("#fef3c7", "#f1f5f9", "👞", "Puma Casual Sneakers", "SoftFoam+ Everyday Wear"),
    variants: ["UK 7", "UK 8", "UK 9", "UK 10"],
    colors: ["#f8fafc", "#0f172a"],
    specs: { Insole: "SoftFoam+", Upper: "Synthetic Leather", Style: "Low-top Casual" },
    rating: 4.4
  },
  {
    id: "crocs-classic-clog",
    category: "footwear",
    brand: "Crocs",
    name: "Crocs Classic Clog Slippers",
    desc: "Feather-light Croslite cushioning, water-friendly & breathable vents.",
    price: 2995,
    mrp: 3995,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "30-day return",
    image: makeArt("#d1fae5", "#e0f2fe", "🩴", "Crocs Classic Clog", "Water-Friendly • Lightweight"),
    variants: ["UK 7", "UK 8", "UK 9", "UK 10"],
    colors: ["#0f172a", "#cbd5e1", "#16a34a"],
    specs: { Material: "Croslite Foam", Weight: "Ultra-light", Care: "Washable" },
    rating: 4.7
  },

  /* 11. Bags & Accessories */
  {
    id: "mokobara-transit-backpack",
    category: "bags",
    brand: "Mokobara",
    name: "Mokobara Transit Tech Backpack (25L)",
    desc: "Water-resistant nylon backpack with padded 16\" laptop sleeve & luggage strap.",
    price: 4999,
    mrp: 6999,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "2-year brand warranty",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Backpack_1_2013-08-04.jpg?width=800",
    variants: ["25L"],
    colors: ["#0f172a", "#475569"],
    specs: { Capacity: "25 Litres", Laptop: "Up to 16 inch", Material: "Water-resistant Nylon" },
    rating: 4.7
  },
  {
    id: "tomtoc-laptop-sleeve",
    category: "bags",
    brand: "tomtoc",
    name: "tomtoc 360° Protective Laptop Sleeve (14\")",
    desc: "CornerArmor shock protection with front accessory organizer pocket.",
    price: 2499,
    mrp: 3299,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "1-year warranty",
    image: makeArt("#f1f5f9", "#dbeafe", "💼", "14\" Laptop Sleeve", "360° CornerArmor Protection"),
    variants: ["13-14 inch", "15-16 inch"],
    colors: ["#334155", "#0f172a"],
    specs: { Fit: "MacBook / Ultrabooks 14\"", Zippers: "YKK", Lining: "Soft Fleece" },
    rating: 4.8
  },
  {
    id: "samsonite-cabin-luggage",
    category: "bags",
    brand: "Samsonite",
    name: "Samsonite Hard-Shell Cabin Spinner (55cm)",
    desc: "Lightweight polycarbonate cabin trolley with TSA lock & 360° silent wheels.",
    price: 8999,
    mrp: 12999,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "3-year global warranty",
    image: makeArt("#fae8ff", "#e0e7ff", "🧳", "Cabin Spinner 55cm", "Polycarbonate • TSA Lock"),
    variants: ["55cm Cabin", "68cm Check-in"],
    colors: ["#1e293b", "#64748b"],
    specs: { Shell: "Polycarbonate", Wheels: "4 Dual Spinners", Lock: "Integrated TSA" },
    rating: 4.7
  },
  {
    id: "rayban-polarized-sunglasses",
    category: "bags",
    brand: "Ray-Ban",
    name: "Ray-Ban Classic Wayfarer Sunglasses",
    desc: "Timeless acetate frame with 100% UV-blocking polarized lenses.",
    price: 8490,
    mrp: 9990,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "1-year brand warranty",
    image: makeArt("#fef9c3", "#e2e8f0", "🕶️", "Wayfarer Sunglasses", "UV400 Polarized Lenses"),
    variants: ["Standard 54mm"],
    colors: ["#0f172a", "#78350f"],
    specs: { Lens: "Polarized UV400", Frame: "Acetate", Case: "Hard Case Included" },
    rating: 4.8
  },

  /* 12. Beauty & Skincare (Featured real brands!) */
  {
    id: "cetaphil-gentle-cleanser",
    category: "beauty",
    brand: "Cetaphil",
    name: "Cetaphil Gentle Skin Cleanser (250ml)",
    desc: "Soap-free dermatologist-recommended daily cleanser for dry & sensitive skin.",
    price: 549,
    mrp: 625,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "Sealed authentic pack",
    image: makeArt("#dbeafe", "#ecfeff", "🧴", "Cetaphil Cleanser", "250ml • Sensitive Skin"),
    variants: ["125ml", "250ml", "500ml"],
    colors: [],
    specs: { Type: "Non-foaming Cleanser", Key: "Niacinamide + Vitamin B5", SkinType: "Dry to Normal" },
    rating: 4.8
  },
  {
    id: "cerave-moisturising-cream",
    category: "beauty",
    brand: "CeraVe",
    name: "CeraVe Moisturising Cream (340g)",
    desc: "Rich barrier-restoring cream with 3 essential ceramides & hyaluronic acid.",
    price: 1299,
    mrp: 1550,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "Sealed authentic pack",
    image: makeArt("#e0f2fe", "#ede9fe", "💧", "CeraVe Cream", "3 Ceramides + Hyaluronic Acid"),
    variants: ["177ml", "340g"],
    colors: [],
    specs: { Key: "Ceramides + HA", Texture: "Fragrance-free Cream", SkinType: "Dry / Very Dry" },
    rating: 4.9
  },
  {
    id: "minimalist-vitamin-c-10",
    category: "beauty",
    brand: "Minimalist",
    name: "Minimalist 10% Vitamin C Face Serum (30ml)",
    desc: "Brightening serum with stable Ethyl Ascorbic Acid & Centella water.",
    price: 664,
    mrp: 699,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "Sealed authentic pack",
    image: makeArt("#fef3c7", "#ffedd5", "✨", "Minimalist Vit C 10%", "30ml • Brightening Serum"),
    variants: ["30ml"],
    colors: [],
    specs: { Active: "10% Vitamin C + 1% AG", FreeFrom: "Fragrance & Essential Oil Free", SkinType: "All" },
    rating: 4.7
  },
  {
    id: "ordinary-hyaluronic-acid",
    category: "beauty",
    brand: "The Ordinary",
    name: "The Ordinary Hyaluronic Acid 2% + B5 (30ml)",
    desc: "Multi-molecular hydration serum that plumps and smooths fine lines.",
    price: 850,
    mrp: 950,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "Sealed authentic pack",
    image: makeArt("#f1f5f9", "#e0e7ff", "🧪", "The Ordinary HA + B5", "30ml • Hydration Serum"),
    variants: ["30ml", "60ml"],
    colors: [],
    specs: { Active: "2% Hyaluronic Acid + B5", Texture: "Lightweight Gel-Serum", SkinType: "All" },
    rating: 4.7
  },
  {
    id: "neutrogena-ultra-sheer-spf50",
    category: "beauty",
    brand: "Neutrogena",
    name: "Neutrogena Ultra Sheer SPF 50+ Sunscreen (88ml)",
    desc: "Broad-spectrum PA++++ dry-touch sunscreen with zero greasy residue.",
    price: 649,
    mrp: 750,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "Sealed authentic pack",
    image: makeArt("#ffedd5", "#e0f2fe", "☀️", "Neutrogena SPF 50+", "Dry-Touch • PA++++"),
    variants: ["30ml", "88ml"],
    colors: [],
    specs: { SPF: "50+ PA++++", Finish: "Matte Dry-Touch", WaterResistant: "80 mins" },
    rating: 4.6
  },
  {
    id: "dot-and-key-vitamin-c-mask",
    category: "beauty",
    brand: "Dot & Key",
    name: "Dot & Key Vitamin C + E Super Bright Moisturizer",
    desc: "Lightweight gel moisturizer with Sicilian blood orange & triple Vitamin C.",
    price: 445,
    mrp: 495,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "Sealed authentic pack",
    image: makeArt("#fef3c7", "#fce7f3", "🍊", "Dot & Key Vit C Gel", "Moisturizer + Glow Boost"),
    variants: ["60ml"],
    colors: [],
    specs: { Key: "Vitamin C + E + Niacinamide", Texture: "Oil-free Gel", SkinType: "Normal / Oily" },
    rating: 4.6
  },
  {
    id: "nivea-soft-body-lotion",
    category: "beauty",
    brand: "Nivea",
    name: "Nivea Soft Light Moisturising Cream & Lip Care Kit",
    desc: "Fast-absorbing Jojoba Oil + Vitamin E moisturizer paired with lip balm.",
    price: 499,
    mrp: 640,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "Sealed authentic pack",
    image: makeArt("#dbeafe", "#f8fafc", "🫧", "Nivea Soft & Lip Kit", "Jojoba Oil + Vitamin E"),
    variants: ["300ml Kit"],
    colors: [],
    specs: { Includes: "300ml Cream + Lip Balm", SkinType: "All", Scent: "Fresh Light" },
    rating: 4.6
  },
  {
    id: "plum-niacinamide-toner",
    category: "beauty",
    brand: "Plum",
    name: "Plum 3% Niacinamide & Rice Water Toner (150ml)",
    desc: "Alcohol-free pore-refining toner that brightens uneven tone gently.",
    price: 399,
    mrp: 475,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "Sealed authentic pack",
    image: makeArt("#ede9fe", "#fce7f3", "🌸", "Plum Rice Water Toner", "3% Niacinamide • Alcohol-Free"),
    variants: ["150ml"],
    colors: [],
    specs: { Key: "3% Niacinamide + Rice Ferment", Formula: "Vegan, Alcohol-Free", SkinType: "Oily / Combination" },
    rating: 4.7
  },

  /* 13. Home Appliances */
  {
    id: "dyson-purifier-cool",
    category: "appliances",
    brand: "Dyson",
    name: "Dyson Purifier Cool HEPA Air Purifier",
    desc: "Captures 99.95% of ultrafine particles with Air Multiplier cooling flow.",
    price: 39900,
    mrp: 45900,
    stock: "In Stock",
    delivery: "Free scheduled delivery",
    warranty: "2-year Dyson India warranty",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Xiaomi_Smart_Air_Purifier_2S.jpg?width=800",
    variants: ["TP07"],
    colors: ["#e2e8f0", "#334155"],
    specs: { Filter: "HEPA H13 + Activated Carbon", Coverage: "Up to 600 sq ft", Control: "App + Remote" },
    rating: 4.7
  },
  {
    id: "roborock-robot-vacuum",
    category: "appliances",
    brand: "Xiaomi",
    name: "Smart LiDAR Robot Vacuum & Mop",
    desc: "4000Pa suction, precision room mapping & automatic dock recharging.",
    price: 22999,
    mrp: 32999,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "1-year warranty",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Xiaomi_robot_vacuum.jpg?width=800",
    variants: ["Standard"],
    colors: ["#f8fafc", "#0f172a"],
    specs: { Suction: "4000Pa", Navigation: "LiDAR Laser", Runtime: "130 mins" },
    rating: 4.6
  },
  {
    id: "philips-hue-starter",
    category: "appliances",
    brand: "Philips",
    name: "Philips Hue Smart Lighting Starter Kit",
    desc: "16 million colors, voice control & ambient desk/room lighting scenes.",
    price: 8999,
    mrp: 10999,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "2-year warranty",
    image: makeArt("#fef3c7", "#e0e7ff", "💡", "Smart LED Lighting Kit", "16M Colors • Voice Control"),
    variants: ["2-Bulb + Bridge"],
    colors: [],
    specs: { Base: "B22 / E27", Ecosystems: "HomeKit, Alexa, Google", Wattage: "9W LED" },
    rating: 4.7
  },

  /* 14. Furniture & Decor */
  {
    id: "ergonomic-mesh-chair",
    category: "furniture",
    brand: "Green Soul",
    name: "Ergonomic Mesh High-Back Office Chair",
    desc: "Breathable Korean mesh, adjustable lumbar support, 3D armrests & headrest.",
    price: 13999,
    mrp: 22999,
    stock: "In Stock",
    delivery: "Free doorstep delivery",
    warranty: "3-year warranty",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Steelcase_Think_office_chair.jpg?width=800",
    variants: ["Black", "Grey"],
    colors: ["#0f172a", "#94a3b8"],
    specs: { Material: "Breathable Mesh", Tilt: "Multi-lock Synchro", MaxLoad: "125 kg" },
    rating: 4.6
  },
  {
    id: "standing-desk-140",
    category: "furniture",
    brand: "IKEA",
    name: "Minimalist Electric Standing Desk (140×70cm)",
    desc: "Dual-motor height adjustment with memory presets & cable tray.",
    price: 24999,
    mrp: 32999,
    stock: "In Stock",
    delivery: "Scheduled delivery",
    warranty: "5-year frame warranty",
    image: makeArt("#fef3c7", "#f1f5f9", "🖥️", "Standing Desk 140cm", "Memory Presets • Solid Top"),
    variants: ["Oak", "Matte Black"],
    colors: ["#d6a979", "#0f172a"],
    specs: { Size: "140 × 70 cm", Height: "72–120 cm", Motor: "Quiet Dual-Motor" },
    rating: 4.8
  },
  {
    id: "minimal-desk-lamp",
    category: "furniture",
    brand: "BenQ",
    name: "LED Architect Studio Desk Lamp",
    desc: "Auto-dimming flicker-free light bar with warm-to-cool color tuning.",
    price: 4999,
    mrp: 6999,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "1-year warranty",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Desk_lamp.jpg?width=800",
    variants: ["Silver", "Black"],
    colors: ["#94a3b8", "#0f172a"],
    specs: { CRI: "95+", Modes: "Warm / Neutral / Cool", Mount: "Weighted Base" },
    rating: 4.6
  },

  /* 15. Kitchen Appliances */
  {
    id: "espresso-maker",
    category: "kitchen",
    brand: "BaristaHome",
    name: "Barista Stainless Espresso Coffee Machine",
    desc: "15-bar Italian pump, precision steam wand & heat-resistant glass carafe.",
    price: 19990,
    mrp: 24990,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "1-year brand warranty",
    image: "assets/images/espresso-machine.jpg",
    variants: ["Brushed Steel"],
    colors: ["#94a3b8", "#0f172a"],
    specs: { Pressure: "15 Bar", Body: "Stainless Steel", Carafe: "Glass Included", Frother: "Steam Wand" },
    rating: 4.6,
    featured: "deals"
  },
  {
    id: "philips-air-fryer",
    category: "kitchen",
    brand: "Philips",
    name: "Philips Digital Air Fryer (4.1L Rapid Air)",
    desc: "Up to 90% less fat crispy cooking with digital touchscreen presets.",
    price: 7999,
    mrp: 11995,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "2-year Philips warranty",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Airfryer.jpg?width=800",
    variants: ["4.1L", "6.2L"],
    colors: ["#0f172a"],
    specs: { Capacity: "4.1 Litres", Power: "1400W", Basket: "Dishwasher-safe" },
    rating: 4.7
  },
  {
    id: "electric-kettle-15l",
    category: "kitchen",
    brand: "Pigeon",
    name: "Stainless Steel Electric Kettle (1.5L)",
    desc: "Fast-boil 1500W kettle with auto shut-off & cool-touch handle.",
    price: 999,
    mrp: 1495,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "1-year warranty",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Electric_kettle_(LRM_20200521_132339-hdr).jpg?width=800",
    variants: ["1.5L"],
    colors: ["#94a3b8"],
    specs: { Capacity: "1.5L", Power: "1500W", Safety: "Boil-dry Protection" },
    rating: 4.4
  },

  /* 16. Sports & Fitness */
  {
    id: "hex-dumbbell-set",
    category: "sports",
    brand: "Kore",
    name: "Rubber-Coated Hex Dumbbell Pair (10kg × 2)",
    desc: "Anti-roll hexagonal cast iron dumbbells with knurled chrome grip.",
    price: 2999,
    mrp: 4499,
    stock: "In Stock",
    delivery: "Free heavy delivery",
    warranty: "1-year warranty",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Aluminium_Dumbbell.jpg?width=800",
    variants: ["5kg × 2", "10kg × 2", "15kg × 2"],
    colors: ["#0f172a"],
    specs: { Weight: "20 kg total", Coating: "Protective Rubber", Grip: "Anti-slip Knurled" },
    rating: 4.6
  },
  {
    id: "tpe-yoga-mat",
    category: "sports",
    brand: "Boldfit",
    name: "Non-Slip 6mm TPE Yoga & Exercise Mat",
    desc: "Eco-friendly dual-layer cushion mat with alignment lines & carry strap.",
    price: 899,
    mrp: 1499,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "6-month warranty",
    image: makeArt("#d1fae5", "#e0f2fe", "🧘", "6mm TPE Yoga Mat", "Non-Slip • Alignment Lines"),
    variants: ["6mm", "8mm"],
    colors: ["#0f766e", "#1e293b"],
    specs: { Thickness: "6mm", Material: "Eco TPE", Size: "183 × 61 cm" },
    rating: 4.7
  },
  {
    id: "resistance-bands-kit",
    category: "sports",
    brand: "Strauss",
    name: "5-Level Resistance Bands Workout Kit",
    desc: "Portable latex strength tubes with door anchor, ankle straps & handles.",
    price: 799,
    mrp: 1299,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "6-month warranty",
    image: makeArt("#fef3c7", "#d1fae5", "💪", "Resistance Bands Set", "5 Tension Levels • Travel Bag"),
    variants: ["5-Band Kit"],
    colors: [],
    specs: { Levels: "10–50 lbs", Includes: "Handles, Anchor, Bag", Material: "Natural Latex" },
    rating: 4.5
  },

  /* 17. Books & Stationery */
  {
    id: "book-clean-code",
    category: "books",
    brand: "Pearson",
    name: "Clean Code: Handbook of Agile Craftsmanship",
    desc: "Essential software engineering classic by Robert C. Martin (Paperback).",
    price: 699,
    mrp: 899,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "Genuine printed edition",
    image: makeArt("#dbeafe", "#ede9fe", "📘", "Clean Code", "Programming Classic • Paperback"),
    variants: ["Paperback"],
    colors: [],
    specs: { Category: "Computer Science", Pages: "464", Format: "Paperback" },
    rating: 4.9
  },
  {
    id: "book-design-everyday-things",
    category: "books",
    brand: "Basic Books",
    name: "The Design of Everyday Things — Don Norman",
    desc: "Foundational book on human-centered UI/UX and product design.",
    price: 549,
    mrp: 699,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "Genuine printed edition",
    image: makeArt("#fee2e2", "#fef3c7", "📕", "Design of Everyday Things", "UX & Product Design"),
    variants: ["Paperback"],
    colors: [],
    specs: { Category: "Design", Pages: "368", Format: "Paperback" },
    rating: 4.8
  },
  {
    id: "moleskine-classic-notebook",
    category: "books",
    brand: "Moleskine",
    name: "Hardcover Dotted Grid Notebook (A5, 240 Pages)",
    desc: "Acid-free ivory paper, ribbon bookmark & elastic closure band.",
    price: 1299,
    mrp: 1599,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "Genuine stationery",
    image: makeArt("#f1f5f9", "#fef9c3", "📓", "Dotted Grid Notebook", "A5 Hardcover • 240 Pages"),
    variants: ["Dotted", "Ruled", "Plain"],
    colors: ["#0f172a", "#1d4ed8"],
    specs: { Size: "A5 (13 × 21 cm)", Pages: "240", Paper: "100 GSM Ivory" },
    rating: 4.7
  },

  /* 18. Toys & Gaming */
  {
    id: "logitech-g502-mouse",
    category: "toys",
    brand: "Logitech",
    name: "Logitech G502 X Wireless Gaming Mouse",
    desc: "HERO 25K optical sensor, LIGHTFORCE hybrid switches & LIGHTSPEED wireless.",
    price: 11495,
    mrp: 14995,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "2-year Logitech warranty",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/G502_Hero.jpg?width=800",
    variants: ["Black", "White"],
    colors: ["#0f172a", "#f8fafc"],
    specs: { Sensor: "HERO 25K DPI", Weight: "89g", Battery: "Up to 130 hrs" },
    rating: 4.8
  },
  {
    id: "mech-keyboard-75",
    category: "toys",
    brand: "Keychron",
    name: "Keychron K2 Wireless Mechanical Keyboard",
    desc: "75% compact hot-swappable Bluetooth/wired keyboard for Mac & Windows.",
    price: 7999,
    mrp: 9499,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "1-year warranty",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Keychron_K4_mechanical_keyboard.jpg?width=800",
    variants: ["Brown Switch", "Red Switch"],
    colors: ["#334155"],
    specs: { Layout: "75% Compact", Connectivity: "Bluetooth 5.1 / USB-C", OS: "macOS & Windows" },
    rating: 4.8
  },
  {
    id: "catan-board-game",
    category: "toys",
    brand: "Catan Studio",
    name: "CATAN Classic Strategy Board Game",
    desc: "Award-winning tabletop game of trading, building & exploration (3–4 players).",
    price: 2499,
    mrp: 2999,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "Authentic boxed edition",
    image: makeArt("#ffedd5", "#fef3c7", "🎲", "CATAN Board Game", "3–4 Players • Strategy"),
    variants: ["Base Game"],
    colors: [],
    specs: { Players: "3–4", Playtime: "60–90 mins", Age: "10+" },
    rating: 4.9
  },

  /* 19. Automotive Accessories */
  {
    id: "70mai-dashcam-4k",
    category: "auto",
    brand: "70mai",
    name: "70mai 4K HDR Smart Car Dash Cam",
    desc: "Ultra-clear night vision recording, built-in GPS & parking surveillance.",
    price: 10999,
    mrp: 14999,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "1-year warranty",
    image: makeArt("#e2e8f0", "#cffafe", "📷", "4K Car Dash Cam", "Night Vision • Built-in GPS"),
    variants: ["Front 4K", "Front + Rear"],
    colors: ["#0f172a"],
    specs: { Video: "4K HDR", Storage: "Up to 256GB microSD", Feature: "ADAS + Parking Mode" },
    rating: 4.7
  },
  {
    id: "magsafe-car-mount",
    category: "auto",
    brand: "Spigen",
    name: "Spigen MagSafe Magnetic Car Vent Mount",
    desc: "Strong N52 neodymium magnets with 360° swivel & secure air-vent clamp.",
    price: 1899,
    mrp: 2499,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "1-year warranty",
    image: makeArt("#e0e7ff", "#f1f5f9", "🧲", "MagSafe Car Mount", "N52 Magnets • 360° Swivel"),
    variants: ["Vent Mount"],
    colors: ["#0f172a"],
    specs: { Compatibility: "MagSafe iPhones & Cases", Grip: "Air Vent Clamp", Rotation: "360°" },
    rating: 4.6
  },
  {
    id: "digital-tyre-inflator",
    category: "auto",
    brand: "Portronics",
    name: "Cordless Digital Tyre Inflator (150 PSI)",
    desc: "Auto shut-off air compressor with LED flashlight for cars & bikes.",
    price: 1999,
    mrp: 2999,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "1-year warranty",
    image: makeArt("#fef3c7", "#e2e8f0", "🚗", "Digital Tyre Inflator", "150 PSI • Auto Shut-Off"),
    variants: ["Cordless USB-C"],
    colors: ["#0f172a"],
    specs: { MaxPSI: "150 PSI", Battery: "4000mAh Rechargeable", Extras: "LED Worklight" },
    rating: 4.6
  },

  /* 20. Personal Care */
  {
    id: "philips-oneblade-trimmer",
    category: "personal-care",
    brand: "Philips",
    name: "Philips OneBlade Hybrid Beard Trimmer",
    desc: "Trim, edge and shave any length of hair comfortably — wet or dry.",
    price: 1699,
    mrp: 2299,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "2-year Philips warranty",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Braun_S3_electric_shaver.jpg?width=800",
    variants: ["Standard", "Pro Kit"],
    colors: ["#16a34a", "#0f172a"],
    specs: { Usage: "Wet & Dry", Blades: "Dual-sided Replaceable", Combs: "3 Stubble Combs" },
    rating: 4.7
  },
  {
    id: "oral-b-electric-brush",
    category: "personal-care",
    brand: "Oral-B",
    name: "Oral-B Vitality Pro Electric Toothbrush",
    desc: "3 brushing modes, oscillating round brush head & 2-minute quad timer.",
    price: 1799,
    mrp: 2499,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "2-year warranty",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Electric_toothbrush_on_a_white_background.jpg?width=800",
    variants: ["Black", "Lilac"],
    colors: ["#0f172a", "#c084fc"],
    specs: { Modes: "Daily, Sensitive, Sensitive+", Timer: "2-Min Built-in", Power: "Rechargeable" },
    rating: 4.7
  },
  {
    id: "dyson-supersonic-style-dryer",
    category: "personal-care",
    brand: "Philips",
    name: "Ionic ThermoProtect Hair Dryer (2100W)",
    desc: "Fast drying with even heat protection & frizz-reducing ionic care.",
    price: 2299,
    mrp: 2999,
    stock: "In Stock",
    delivery: "Free delivery",
    warranty: "2-year warranty",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Hair_dryer.jpg?width=800",
    variants: ["2100W"],
    colors: ["#db2777", "#0f172a"],
    specs: { Power: "2100W", Settings: "6 Heat/Speed", Nozzle: "Slim Concentrator" },
    rating: 4.6
  },
  /* Additional products for richer sections */
  {
    id: "canon-eos-r50",
    category: "cameras",
    brand: "Canon",
    name: "Canon EOS R50 Mirrorless Camera (18-45mm Kit)",
    desc: "24.2MP APS-C sensor, 4K 30p uncropped video & dual-pixel autofocus.",
    price: 68990,
    mrp: 75995,
    stock: "In Stock",
    delivery: "Insured express courier",
    warranty: "2-year Canon India warranty",
    image: makeArt("#e2e8f0", "#f8fafc", "📷", "Canon EOS R50", "24.2MP APS-C • 4K 30p"),
    variants: ["18-45mm Kit", "Body Only"],
    colors: ["#0f172a", "#f8fafc"],
    specs: { Sensor: "24.2MP APS-C", Video: "4K 30p", Weight: "375g" },
    rating: 4.7,
    featured: "new"
  },
  {
    id: "lg-c4-oled-tv",
    category: "tvs",
    brand: "LG",
    name: "LG C4 55\" 4K OLED evo Smart TV (144Hz)",
    desc: "Self-lit OLED pixels, Dolby Vision IQ, HDMI 2.1 gaming & α9 AI processor.",
    price: 119990,
    mrp: 159990,
    stock: "In Stock",
    delivery: "Scheduled wall-mount delivery",
    warranty: "1-year LG India warranty",
    image: makeArt("#0f172a", "#312e81", "📺", "LG C4 OLED evo", "55\" 4K 144Hz • Dolby Vision"),
    variants: ["55 inch", "65 inch"],
    colors: ["#0f172a"],
    specs: { Panel: "OLED evo 4K", Refresh: "144Hz VRR", HDR: "Dolby Vision / Atmos" },
    rating: 4.9,
    featured: "bestseller"
  },
  {
    id: "ipad-pro-13-m4",
    category: "tablets",
    brand: "Apple",
    name: "Apple iPad Pro 13\" M4 (256GB, Ultra Retina XDR)",
    desc: "Tandem OLED display in an ultra-thin 5.1mm enclosure powered by Apple M4.",
    price: 129900,
    mrp: 139900,
    stock: "In Stock",
    delivery: "Free 24–48hr express delivery",
    warranty: "1-year Apple India warranty",
    image: "assets/images/ipad-pro-m4.jpg",
    variants: ["256GB Wi-Fi", "512GB Wi-Fi", "256GB Cellular"],
    colors: ["#0f172a", "#e2e8f0"],
    specs: { Display: "13\" Tandem OLED", Chip: "Apple M4", Thickness: "5.1mm" },
    rating: 4.9,
    featured: "bestseller"
  },
  {
    id: "galaxy-watch-7",
    category: "wearables",
    brand: "Samsung",
    name: "Samsung Galaxy Watch 7 (44mm Bluetooth)",
    desc: "3nm processor, dual-frequency GPS, Energy Score & sleek sapphire glass.",
    price: 27999,
    mrp: 32999,
    stock: "In Stock",
    delivery: "Free express delivery",
    warranty: "1-year Samsung India warranty",
    image: "assets/images/galaxy-watch-ultra.jpg",
    variants: ["40mm", "44mm"],
    colors: ["#16a34a", "#e2e8f0"],
    specs: { Case: "44mm Armor Aluminum", Chip: "Exynos W1000 3nm", GPS: "Dual-Frequency" },
    rating: 4.7,
    featured: "new"
  },
  {
    id: "apple-watch-series-10",
    category: "wearables",
    brand: "Apple",
    name: "Apple Watch Series 10 (46mm GPS)",
    desc: "Thinnest Apple Watch ever with wide-angle OLED display & fast charging.",
    price: 46900,
    mrp: 49900,
    stock: "In Stock",
    delivery: "Free 24–48hr delivery",
    warranty: "1-year Apple India warranty",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Apple_Watch_Series.jpg?width=800",
    variants: ["42mm GPS", "46mm GPS", "46mm Cellular"],
    colors: ["#0f172a", "#e5c1b5", "#e2e8f0"],
    specs: { Case: "46mm Aluminum", Charging: "80% in 30 min", Rating: "WR50" },
    rating: 4.8,
    featured: "bestseller"
  },
  {
    id: "samsung-galaxy-tab-s9-fe",
    category: "tablets",
    brand: "Samsung",
    name: "Samsung Galaxy Tab S9 FE (128GB, S Pen)",
    desc: "10.9\" 90Hz display, IP68 water resistance & included S Pen for notes.",
    price: 34999,
    mrp: 44999,
    stock: "In Stock",
    delivery: "Free express delivery",
    warranty: "1-year Samsung India warranty",
    image: "assets/images/galaxy-tab-s10-plus.jpg",
    variants: ["6GB/128GB Wi-Fi", "8GB/256GB 5G"],
    colors: ["#94a3b8", "#dbeafe", "#d1fae5"],
    specs: { Display: "10.9\" 90Hz LCD", Rating: "IP68", Stylus: "S Pen included" },
    rating: 4.7,
    featured: "bestseller"
  },
  {
    id: "xbox-series-x",
    category: "gaming",
    brand: "Microsoft",
    name: "Xbox Series X Console (1TB SSD)",
    desc: "12 teraflops of power, true 4K 120fps gaming & Quick Resume library.",
    price: 49990,
    mrp: 55990,
    stock: "In Stock",
    delivery: "Free express delivery",
    warranty: "1-year Microsoft warranty",
    image: makeArt("#d1fae5", "#1f2937", "🎮", "Xbox Series X", "1TB SSD • 4K 120Hz"),
    variants: ["1TB Standard"],
    colors: ["#0f172a"],
    specs: { Storage: "1TB Custom NVMe", Output: "4K 120Hz", Power: "12 TFLOPS" },
    rating: 4.8,
    featured: "new"
  },
  {
    id: "samsung-odyssey-g7",
    category: "tvs",
    brand: "Samsung",
    name: "Samsung Odyssey G7 32\" Curved Gaming Monitor",
    desc: "QHD 240Hz 1ms panel with G-Sync compatibility & 1000R immersion curve.",
    price: 44999,
    mrp: 59999,
    stock: "In Stock",
    delivery: "Free insured delivery",
    warranty: "3-year Samsung warranty",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Samsung_TV.jpg?width=800",
    variants: ["27 inch", "32 inch"],
    colors: ["#0f172a"],
    specs: { Panel: "32\" QHD 1000R", Refresh: "240Hz 1ms", Sync: "G-Sync + FreeSync" },
    rating: 4.7,
    featured: "new"
  }
];

window.formatINR = function (num) {
  return "₹" + Number(num || 0).toLocaleString("en-IN");
};

/* ==========================================================================
   RICH VARIANT & PRODUCT METADATA ENRICHMENT
   Adds manufacturer-accurate named colours, storage/size/RAM/SSD price
   deltas, availability states, warranty options, dimensions, compatibility,
   and Q&A without breaking existing product identifiers.
   ========================================================================== */
(function enrichCatalog() {
  const VARIANT_OVERRIDES = {
    "iphone-17-pro": {
      colorOptions: [
        { name: "Natural Titanium", hex: "#b8b2a6", filter: "none", image: "assets/images/iphone-16-pro.jpg", available: true },
        { name: "Black Titanium", hex: "#1f2429", filter: "brightness(0.72) contrast(1.12)", image: "assets/images/iphone-16-pro.jpg", available: true },
        { name: "White Titanium", hex: "#f1f3f5", filter: "brightness(1.1) saturate(0.45)", image: "assets/images/iphone-16-pro.jpg", available: true },
        { name: "Desert Titanium", hex: "#c7a483", filter: "sepia(0.28) saturate(1.15)", image: "assets/images/iphone-16-pro.jpg", available: false }
      ],
      optionLabel: "Storage",
      options: [
        { label: "256GB", delta: 0, mrpDelta: 0, available: true },
        { label: "512GB", delta: 20000, mrpDelta: 20000, available: true },
        { label: "1TB", delta: 40000, mrpDelta: 40000, available: true }
      ],
      extraLabel: "Network & SIM",
      extraOptions: ["5G Unlocked • Dual eSIM", "5G Unlocked • Nano-SIM + eSIM"],
      dimensions: "149.6 × 71.5 × 8.25 mm • 199 g",
      boxContents: ["iPhone 17 Pro", "USB-C Woven Charge Cable (1m)", "Documentation"],
      compatibility: "MagSafe accessories, Qi2 chargers, AirPods, Apple Watch, USB-C displays",
      protectionOptions: [
        { label: "Standard 1-Year Warranty (Included)", delta: 0 },
        { label: "Aura Care+ 2-Year Protection (+₹11,900)", delta: 11900 }
      ]
    },
    "galaxy-s25-ultra": {
      colorOptions: [
        { name: "Titanium Silverblue", hex: "#9cb0c4", filter: "none", image: "assets/images/galaxy-s25-ultra.jpg", available: true },
        { name: "Titanium Gray", hex: "#7e8288", filter: "saturate(0.35) brightness(0.95)", image: "assets/images/galaxy-s25-ultra.jpg", available: true },
        { name: "Titanium Black", hex: "#1b1f24", filter: "brightness(0.7) contrast(1.15)", image: "assets/images/galaxy-s25-ultra.jpg", available: true },
        { name: "Titanium Whitesilver", hex: "#e5e9ee", filter: "brightness(1.1) saturate(0.3)", image: "assets/images/galaxy-s25-ultra.jpg", available: false }
      ],
      optionLabel: "RAM & Storage",
      options: [
        { label: "12GB / 256GB", delta: 0, mrpDelta: 0, available: true },
        { label: "12GB / 512GB", delta: 12000, mrpDelta: 12000, available: true },
        { label: "12GB / 1TB", delta: 36000, mrpDelta: 36000, available: true }
      ],
      extraLabel: "SIM & Network",
      extraOptions: ["5G Dual Nano-SIM + eSIM", "5G Global Unlocked"],
      dimensions: "162.8 × 77.6 × 8.2 mm • 218 g",
      boxContents: ["Galaxy S25 Ultra", "Built-in S Pen", "USB-C Cable", "Ejection Pin"],
      compatibility: "Galaxy Watch Ultra, Galaxy Buds3 Pro, 45W PD Fast Chargers",
      protectionOptions: [
        { label: "Standard 1-Year Warranty (Included)", delta: 0 },
        { label: "Samsung Care+ Screen Plan (+₹9,999)", delta: 9999 }
      ]
    },
    "pixel-9-pro": {
      colorOptions: [
        { name: "Porcelain", hex: "#eeeae2", filter: "none", image: "assets/images/pixel-9-pro.jpg", available: true },
        { name: "Hazel", hex: "#8e938a", filter: "hue-rotate(15deg) brightness(0.92)", image: "assets/images/pixel-9-pro.jpg", available: true },
        { name: "Rose Quartz", hex: "#e4c2c6", filter: "sepia(0.25) hue-rotate(-25deg)", image: "assets/images/pixel-9-pro.jpg", available: true },
        { name: "Obsidian", hex: "#1f2328", filter: "brightness(0.68) contrast(1.15)", image: "assets/images/pixel-9-pro.jpg", available: true }
      ],
      optionLabel: "Storage",
      options: [
        { label: "128GB", delta: -9000, mrpDelta: -9000, available: true },
        { label: "256GB", delta: 0, mrpDelta: 0, available: true },
        { label: "512GB", delta: 15000, mrpDelta: 15000, available: false }
      ],
      extraLabel: "Network",
      extraOptions: ["5G Sub-6 • Nano-SIM + eSIM"],
      dimensions: "152.8 × 72.0 × 8.5 mm • 199 g",
      boxContents: ["Pixel 9 Pro", "USB-C to USB-C Cable (1m)", "SIM Tool"],
      compatibility: "Pixel Watch, Qi Wireless Chargers, USB-C PD 30W+"
    },
    "iphone-17": {
      colorOptions: [
        { name: "Black", hex: "#171a1f", filter: "brightness(0.74) contrast(1.12)", image: "assets/images/iphone-16-pro.jpg", available: true },
        { name: "Ultramarine", hex: "#4a6fa5", filter: "hue-rotate(190deg) saturate(1.2)", image: "assets/images/iphone-16-pro.jpg", available: true },
        { name: "Teal", hex: "#4d8b8c", filter: "hue-rotate(150deg) saturate(1.1)", image: "assets/images/iphone-16-pro.jpg", available: true },
        { name: "White", hex: "#f4f5f7", filter: "brightness(1.1) saturate(0.35)", image: "assets/images/iphone-16-pro.jpg", available: true }
      ],
      optionLabel: "Storage",
      options: [
        { label: "128GB", delta: 0, mrpDelta: 0, available: true },
        { label: "256GB", delta: 10000, mrpDelta: 10000, available: true },
        { label: "512GB", delta: 30000, mrpDelta: 30000, available: true }
      ]
    },
    "oneplus-13": {
      colorOptions: [
        { name: "Midnight Ocean", hex: "#1e3a5f", available: true },
        { name: "Arctic Dawn", hex: "#eef2f6", available: true },
        { name: "Black Eclipse", hex: "#18181b", available: true }
      ],
      optionLabel: "RAM & Storage",
      options: [
        { label: "12GB / 256GB", delta: 0, mrpDelta: 0, available: true },
        { label: "16GB / 512GB", delta: 7000, mrpDelta: 7000, available: true },
        { label: "24GB / 1TB", delta: 18000, mrpDelta: 18000, available: false }
      ]
    },
    "motorola-edge-60-pro": {
      colorOptions: [
        { name: "Pantone Shadow", hex: "#334155", available: true },
        { name: "Pantone Dazzling Blue", hex: "#0284c7", available: true },
        { name: "Pantone Sparkling Grape", hex: "#6d28d9", available: true }
      ],
      optionLabel: "RAM & Storage",
      options: [
        { label: "8GB / 256GB", delta: 0, mrpDelta: 0, available: true },
        { label: "12GB / 256GB", delta: 4000, mrpDelta: 4000, available: true }
      ]
    },
    "macbook-air-m4": {
      colorOptions: [
        { name: "Midnight", hex: "#1c2434", filter: "none", image: "assets/images/macbook-pro-m4.jpg", available: true },
        { name: "Starlight", hex: "#e5dec9", filter: "brightness(1.12) sepia(0.2)", image: "assets/images/macbook-pro-m4.jpg", available: true },
        { name: "Silver", hex: "#d8dce1", filter: "brightness(1.15) saturate(0.2)", image: "assets/images/macbook-pro-m4.jpg", available: true },
        { name: "Sky Blue", hex: "#a9c5db", filter: "brightness(1.08) hue-rotate(10deg)", image: "assets/images/macbook-pro-m4.jpg", available: true }
      ],
      optionLabel: "Chip / Memory / SSD",
      options: [
        { label: "M4 • 16GB / 256GB", delta: 0, mrpDelta: 0, available: true },
        { label: "M4 • 16GB / 512GB", delta: 20000, mrpDelta: 20000, available: true },
        { label: "M4 • 24GB / 512GB", delta: 40000, mrpDelta: 40000, available: true }
      ],
      extraLabel: "Display & Adapter",
      extraOptions: ["13.6\" Liquid Retina • 30W USB-C", "13.6\" Liquid Retina • 70W Fast Charge"],
      dimensions: "30.41 × 21.5 × 1.13 cm • 1.24 kg",
      boxContents: ["MacBook Air 13-inch", "USB-C to MagSafe 3 Cable (2m)", "USB-C Power Adapter"],
      compatibility: "Up to two 6K external displays, Thunderbolt 4 hubs, AirPods",
      protectionOptions: [
        { label: "Standard 1-Year Warranty (Included)", delta: 0 },
        { label: "Extended 3-Year Care+ (+₹19,900)", delta: 19900 }
      ]
    },
    "lenovo-ideapad-slim-5": {
      colorOptions: [
        { name: "Cloud Grey", hex: "#94a3b8", available: true },
        { name: "Abyss Blue", hex: "#1e3a5f", available: true }
      ],
      optionLabel: "Processor / RAM / SSD",
      options: [
        { label: "Core Ultra 5 • 16GB / 512GB", delta: 0, mrpDelta: 0, available: true },
        { label: "Core Ultra 7 • 16GB / 1TB", delta: 14000, mrpDelta: 15000, available: true }
      ]
    },
    "lenovo-loq-gaming": {
      colorOptions: [
        { name: "Luna Grey", hex: "#475569", available: true }
      ],
      optionLabel: "GPU / RAM / SSD",
      options: [
        { label: "RTX 4050 • 16GB / 512GB", delta: 0, mrpDelta: 0, available: true },
        { label: "RTX 4060 • 24GB / 1TB", delta: 22000, mrpDelta: 24000, available: true }
      ]
    },
    "asus-rog-zephyrus": {
      colorOptions: [
        { name: "Eclipse Gray", hex: "#1f2937", available: true },
        { name: "Platinum White", hex: "#e5e7eb", available: true }
      ],
      optionLabel: "Memory / SSD / GPU",
      options: [
        { label: "RTX 4060 • 16GB / 1TB OLED", delta: 0, mrpDelta: 0, available: true },
        { label: "RTX 4070 • 32GB / 1TB OLED", delta: 35000, mrpDelta: 38000, available: true }
      ]
    },
    "sony-wh1000xm5": {
      colorOptions: [
        { name: "Black", hex: "#111827", filter: "none", image: "assets/images/sony-wh1000xm5.jpg", available: true },
        { name: "Platinum Silver", hex: "#d6d3d1", filter: "brightness(1.22) saturate(0.2)", image: "assets/images/sony-wh1000xm5.jpg", available: true },
        { name: "Midnight Blue", hex: "#1e3a5f", filter: "hue-rotate(190deg) saturate(1.2)", image: "assets/images/sony-wh1000xm5.jpg", available: true }
      ]
    },
    "airpods-pro-2": {
      colorOptions: [
        { name: "White", hex: "#f8fafc", available: true }
      ],
      optionLabel: "Protection Plan",
      options: [
        { label: "Standard 1-Year Warranty", delta: 0, mrpDelta: 0, available: true },
        { label: "2-Year Care+ Audio Plan", delta: 2900, mrpDelta: 2900, available: true }
      ]
    }
  };

  window.AURA_PRODUCTS.forEach((p) => {
    const ov = VARIANT_OVERRIDES[p.id] || {};
    if (ov.colorOptions) p.colorOptions = ov.colorOptions;
    else if (!p.colorOptions) {
      const hexes = p.colors && p.colors.length ? p.colors : [];
      p.colorOptions = hexes.map((hex, i) => ({
        name: i === 0 ? "Signature" : `Finish ${i + 1}`,
        hex,
        available: true
      }));
    }

    p.optionLabel =
      ov.optionLabel ||
      (p.category === "fashion"
        ? "Clothing Size"
        : p.category === "footwear"
        ? "Shoe Size (UK)"
        : p.category === "wearables"
        ? "Strap & Case"
        : p.category === "beauty"
        ? "Pack Size"
        : p.category === "books"
        ? "Format"
        : "Configuration");

    if (ov.options) {
      p.options = ov.options;
    } else if (!p.options) {
      p.options = (p.variants && p.variants.length ? p.variants : ["Standard"]).map((label, idx) => ({
        label,
        delta: 0,
        mrpDelta: 0,
        available: true,
        isDefault: idx === 0
      }));
    }

    if (ov.extraLabel) {
      p.extraLabel = ov.extraLabel;
      p.extraOptions = ov.extraOptions;
    }
    p.dimensions = ov.dimensions || "Standard retail packaging";
    p.boxContents = ov.boxContents || [p.name, "Warranty Card & Quick Start Guide"];
    p.compatibility = ov.compatibility || "See manufacturer specification sheet for exact device compatibility.";
    p.protectionOptions = ov.protectionOptions || [
      { label: p.warranty || "Standard Manufacturer Warranty (Included)", delta: 0 }
    ];
    p.sku = `AUR-${p.id.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10)}`;
    p.faqs = [
      {
        q: `Does ${p.name} include an official GST invoice?`,
        a: `Yes, all orders include an itemized GST invoice suitable for warranty claims and business reimbursement.`
      },
      {
        q: `What is the warranty and return coverage?`,
        a: `${p.warranty || "Official brand warranty applies."} Defective or damaged units are eligible for a 7-day replacement window.`
      },
      {
        q: `How quickly is delivery dispatched across India?`,
        a: `Standard dispatch is within 24 business hours. Metro deliveries typically arrive in 1–2 days.`
      }
    ];
  });
})();
