import type { Currency, Language, LocalizedText } from './types.ts';

export const LANGUAGE_LABELS: Record<Language, string> = {
  vi: 'Tiếng Việt',
  en: 'English',
  ms: 'Bahasa Melayu',
  zh: '简体中文',
  ja: '日本語',
  ko: '한국어',
};

export const CURRENCY_RATES: Record<Currency, { rate: number; symbol: string; decimals: number }> = {
  VND: { rate: 1, symbol: 'đ', decimals: 0 },
  MYR: { rate: 0.00018, symbol: 'RM', decimals: 2 },
  USD: { rate: 0.00004, symbol: '$', decimals: 2 },
};

export function formatMoney(amountVnd: number, currency: Currency = 'VND'): string {
  const cfg = CURRENCY_RATES[currency];
  const value = amountVnd * cfg.rate;
  if (currency === 'VND') {
    return `${new Intl.NumberFormat('vi-VN').format(Math.round(value))}đ`;
  }
  return `${cfg.symbol}${value.toFixed(cfg.decimals)}`;
}

export function pickText(text: LocalizedText | undefined, lang: Language): string {
  if (!text) return '';
  return text[lang] || text.vi || text.en || '';
}

export interface TranslationDict {
  nav: {
    menu: string;
    reserve: string;
    events: string;
    heritage: string;
    story: string;
    bookTable: string;
    orderNow: string;
    rewards: string;
    cart: string;
    trackOrder: string;
    mealBuilder: string;
    locations: string;
    management: string;
  };
  common: {
    loading: string;
    save: string;
    cancel: string;
    confirm: string;
    search: string;
    all: string;
    addToCart: string;
    added: string;
    viewAll: string;
    learnMore: string;
    print: string;
    close: string;
    demoLabel: string;
    conceptImagery: string;
    unavailable: string;
    guests: string;
    perGuest: string;
    subtotal: string;
    total: string;
    tax: string;
    deliveryFee: string;
    discount: string;
    status: string;
    branch: string;
  };
  home: {
    exploreMenu: string;
    quickDineIn: string;
    quickDelivery: string;
    quickMealBuilder: string;
    quickEvents: string;
    storyTitle: string;
    storyLead: string;
    signatureTitle: string;
    signatureSub: string;
    categoriesTitle: string;
    vipTitle: string;
    vipDesc: string;
    heritageTitle: string;
    heritageDesc: string;
    eventsTitle: string;
    promoTitle: string;
    rewardsTitle: string;
    rewardsDesc: string;
    galleryTitle: string;
    locationsTitle: string;
    finalCtaTitle: string;
    finalCtaDesc: string;
    demoNoticeTitle: string;
    demoNoticeBody: string;
  };
  menu: {
    title: string;
    subtitle: string;
    editorialMode: string;
    orderMode: string;
    searchPlaceholder: string;
    signatureOnly: string;
    spicyFilter: string;
    dietaryFilter: string;
    allergenWarning: string;
    pairingsTitle: string;
    printMenu: string;
    favoritesOnly: string;
  };
  reserve: {
    title: string;
    subtitle: string;
    stepBranch: string;
    stepTime: string;
    stepDetails: string;
    selectZone: string;
    indoor: string;
    outdoor: string;
    vip: string;
    anyZone: string;
    checkAvailability: string;
    confirmedTitle: string;
    lookupTitle: string;
    lookupBtn: string;
  };
  commerce: {
    cartTitle: string;
    emptyCart: string;
    checkoutTitle: string;
    orderChannel: string;
    dineInQr: string;
    takeaway: string;
    delivery: string;
    customerName: string;
    phone: string;
    address: string;
    voucherPlaceholder: string;
    apply: string;
    placeOrder: string;
    orderConfirmed: string;
    trackTitle: string;
    groupOrderTitle: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationDict> = {
  vi: {
    nav: {
      menu: 'Thực đơn',
      reserve: 'Đặt bàn',
      events: 'Tiệc & VIP',
      heritage: 'Di sản',
      story: 'Câu chuyện',
      bookTable: 'Đặt bàn',
      orderNow: 'Đặt món ngay',
      rewards: 'Thành viên',
      cart: 'Giỏ hàng',
      trackOrder: 'Theo dõi đơn',
      mealBuilder: 'Gợi ý mâm',
      locations: 'Chi nhánh',
      management: 'Malay House 360',
    },
    common: {
      loading: 'Đang tải dữ liệu...',
      save: 'Lưu',
      cancel: 'Hủy',
      confirm: 'Xác nhận',
      search: 'Tìm kiếm',
      all: 'Tất cả',
      addToCart: 'Thêm vào giỏ',
      added: 'Đã thêm',
      viewAll: 'Xem tất cả',
      learnMore: 'Tìm hiểu thêm',
      print: 'In tài liệu',
      close: 'Đóng',
      demoLabel: 'Dữ liệu minh họa (Demo)',
      conceptImagery: 'Hình ảnh phối cảnh minh họa (Concept Imagery)',
      unavailable: 'Tạm hết món',
      guests: 'khách',
      perGuest: '/ khách',
      subtotal: 'Tạm tính',
      total: 'Tổng thanh toán',
      tax: 'Thuế GTGT (8%)',
      deliveryFee: 'Phí giao hàng',
      discount: 'Giảm giá',
      status: 'Trạng thái',
      branch: 'Chi nhánh',
    },
    home: {
      exploreMenu: 'Khám phá thực đơn',
      quickDineIn: 'Đặt bàn tại nhà hàng',
      quickDelivery: 'Giao hàng & Mang đi',
      quickMealBuilder: 'Xây dựng bữa ăn',
      quickEvents: 'Phòng VIP & Sự kiện',
      storyTitle: 'Bản sắc nhiệt đới đương đại',
      storyLead: 'Tại Malay House, mỗi món ăn là hành trình tôn vinh gia vị Rang Chậm từ bán đảo Mã Lai đến Borneo.',
      signatureTitle: 'Những món biểu tượng',
      signatureSub: 'Tuyển chọn từ gian bếp trung tâm — nơi hương lá dứa, nước cốt dừa và khói wok hei hòa quyện.',
      categoriesTitle: 'Danh mục ẩm thực',
      vipTitle: 'Phòng riêng & Không gian di sản',
      vipDesc: 'Các phòng VIP tách biệt với bàn gỗ teak tự nhiên và ánh sáng ấm cúng, sẵn sàng cho buổi gặp gỡ gia đình hay tiếp đón doanh nghiệp.',
      heritageTitle: 'Khám phá 8 vùng ẩm thực Malaysia',
      heritageDesc: 'Từ Kuala Lumpur sôi động đến thủ phủ Penang và miền đảo Borneo.',
      eventsTitle: 'Tiệc riêng, Hội nghị & Catering',
      promoTitle: 'Ưu đãi theo mùa',
      rewardsTitle: 'Malay House Rewards',
      rewardsDesc: 'Tích điểm trên mỗi hóa đơn, nhận ưu đãi sinh nhật và thẻ quà tặng điện tử.',
      galleryTitle: 'Không gian & Mỹ thực',
      locationsTitle: 'Hệ thống chi nhánh (Minh họa)',
      finalCtaTitle: 'Sẵn sàng cho trải nghiệm Malaysia trọn vẹn?',
      finalCtaDesc: 'Đặt bàn trước để chúng tôi chuẩn bị vị trí tốt nhất cùng sự đón tiếp chu đáo.',
      demoNoticeTitle: 'Thông tin minh bạch về bản trải nghiệm',
      demoNoticeBody: 'Các địa chỉ chi nhánh, đánh giá mẫu và dữ liệu vận hành đang ở chế độ Demo. Không phát sinh thanh toán thật hoặc chứng nhận thương mại chưa xác minh.',
    },
    menu: {
      title: 'Thực đơn Malaysia',
      subtitle: 'Hơn 30 món ăn, thức uống và combo tuyển chọn từ công thức chuẩn hóa.',
      editorialMode: 'Xem tạp chí',
      orderMode: 'Chế độ đặt món',
      searchPlaceholder: 'Tìm tên món, nguyên liệu hoặc vùng miền...',
      signatureOnly: 'Món biểu tượng',
      spicyFilter: 'Độ cay',
      dietaryFilter: 'Chế độ ăn',
      allergenWarning: 'Lưu ý dị ứng: Bếp có xử lý đậu phộng, hải sản có vỏ và gluten. Không cam kết tuyệt đối không lây nhiễm chéo.',
      pairingsTitle: 'Gợi ý dùng kèm hoàn hảo',
      printMenu: 'In thực đơn',
      favoritesOnly: 'Yêu thích',
    },
    reserve: {
      title: 'Đặt bàn trực tuyến',
      subtitle: 'Hệ thống kiểm tra bàn trống theo thời gian thực và chống trùng lịch tự động.',
      stepBranch: '1. Chi nhánh & Ngày giờ',
      stepTime: '2. Khung giờ & Khu vực',
      stepDetails: '3. Thông tin khách hàng',
      selectZone: 'Chọn khu vực',
      indoor: 'Trong nhà',
      outdoor: 'Sân vườn',
      vip: 'Phòng VIP',
      anyZone: 'Linh hoạt',
      checkAvailability: 'Kiểm tra bàn trống',
      confirmedTitle: 'Ghi nhận đặt bàn thành công',
      lookupTitle: 'Tra cứu lịch đặt bàn',
      lookupBtn: 'Tra cứu',
    },
    commerce: {
      cartTitle: 'Giỏ hàng của bạn',
      emptyCart: 'Giỏ hàng đang trống. Hãy khám phá thực đơn Malay House.',
      checkoutTitle: 'Thanh toán đơn hàng',
      orderChannel: 'Hình thức nhận món',
      dineInQr: 'Tại bàn (QR)',
      takeaway: 'Tự đến lấy',
      delivery: 'Giao tận nơi',
      customerName: 'Họ và tên',
      phone: 'Số điện thoại',
      address: 'Địa chỉ giao hàng',
      voucherPlaceholder: 'Nhập mã ưu đãi (vd: WELCOME10)',
      apply: 'Áp dụng',
      placeOrder: 'Xác nhận đặt món (Demo)',
      orderConfirmed: 'Đơn hàng đã chuyển thẳng đến bếp!',
      trackTitle: 'Theo dõi trạng thái đơn hàng',
      groupOrderTitle: 'Đặt món theo nhóm',
    },
  },
  en: {
    nav: {
      menu: 'Menu',
      reserve: 'Reservations',
      events: 'Events',
      heritage: 'Heritage',
      story: 'Our Story',
      bookTable: 'Book Table',
      orderNow: 'Order Online',
      rewards: 'Rewards',
      cart: 'Cart',
      trackOrder: 'Track Order',
      mealBuilder: 'Meal Builder',
      locations: 'Locations',
      management: 'Malay House 360',
    },
    common: {
      loading: 'Loading...',
      save: 'Save',
      cancel: 'Cancel',
      confirm: 'Confirm',
      search: 'Search',
      all: 'All',
      addToCart: 'Add to Cart',
      added: 'Added',
      viewAll: 'View All',
      learnMore: 'Learn More',
      print: 'Print',
      close: 'Close',
      demoLabel: 'Demonstration Data',
      conceptImagery: 'Concept Imagery',
      unavailable: 'Sold Out',
      guests: 'guests',
      perGuest: '/ guest',
      subtotal: 'Subtotal',
      total: 'Total',
      tax: 'VAT (8%)',
      deliveryFee: 'Delivery Fee',
      discount: 'Discount',
      status: 'Status',
      branch: 'Branch',
    },
    home: {
      exploreMenu: 'Explore Menu',
      quickDineIn: 'Reserve a Table',
      quickDelivery: 'Delivery & Takeaway',
      quickMealBuilder: 'Smart Meal Builder',
      quickEvents: 'Private Dining & VIP',
      storyTitle: 'Modern Tropical Heritage',
      storyLead: 'At Malay House, every dish honors slow-toasted spices from the Malay Peninsula to Borneo.',
      signatureTitle: 'Signature Dishes',
      signatureSub: 'Crafted daily around pandan coconut rice, slow-braised rendang, and smoky wok hei.',
      categoriesTitle: 'Culinary Categories',
      vipTitle: 'Private Dining & VIP Rooms',
      vipDesc: 'Intimate teak-lined rooms tailored for family milestones and executive hospitality.',
      heritageTitle: 'Explore 8 Culinary Regions',
      heritageDesc: 'From Kuala Lumpur streets to Penang heritage shophouses and Sarawak.',
      eventsTitle: 'Events, Catering & Corporate',
      promoTitle: 'Seasonal Offers',
      rewardsTitle: 'Malay House Rewards',
      rewardsDesc: 'Earn points ledger-safely on every visit, enjoy birthday perks and digital gift cards.',
      galleryTitle: 'Atmosphere & Cuisine',
      locationsTitle: 'Locations (Demo)',
      finalCtaTitle: 'Ready for an authentic Malaysian table?',
      finalCtaDesc: 'Book your table in advance for warm hospitality and your preferred seating zone.',
      demoNoticeTitle: 'Transparency & Demo Notice',
      demoNoticeBody: 'Branch addresses, orders, and operational records are fictional demonstration data. No real charges or unverified certifications apply.',
    },
    menu: {
      title: 'Malaysian Menu',
      subtitle: 'Curated dishes, drinks, and sharing sets built from standardized recipes.',
      editorialMode: 'Editorial View',
      orderMode: 'Ordering Mode',
      searchPlaceholder: 'Search dish, ingredient, or region...',
      signatureOnly: 'Signatures',
      spicyFilter: 'Spice',
      dietaryFilter: 'Dietary',
      allergenWarning: 'Allergen note: Kitchen handles peanuts, shellfish, and gluten. Zero cross-contamination cannot be guaranteed.',
      pairingsTitle: 'Curated Pairings',
      printMenu: 'Print Menu',
      favoritesOnly: 'Favorites',
    },
    reserve: {
      title: 'Smart Reservations',
      subtitle: 'Real-time availability validation with automatic double-booking prevention.',
      stepBranch: '1. Branch & Date',
      stepTime: '2. Time & Seating',
      stepDetails: '3. Guest Details',
      selectZone: 'Seating Zone',
      indoor: 'Indoor',
      outdoor: 'Garden Outdoor',
      vip: 'VIP Room',
      anyZone: 'Any Available',
      checkAvailability: 'Check Availability',
      confirmedTitle: 'Reservation Recorded',
      lookupTitle: 'Look up Reservation',
      lookupBtn: 'Search',
    },
    commerce: {
      cartTitle: 'Your Cart',
      emptyCart: 'Your cart is empty. Explore our Malaysian heritage menu.',
      checkoutTitle: 'Checkout',
      orderChannel: 'Fulfillment Channel',
      dineInQr: 'Dine-in QR',
      takeaway: 'Takeaway',
      delivery: 'Delivery',
      customerName: 'Full Name',
      phone: 'Phone Number',
      address: 'Delivery Address',
      voucherPlaceholder: 'Voucher code (e.g. WELCOME10)',
      apply: 'Apply',
      placeOrder: 'Place Order (Demo)',
      orderConfirmed: 'Order routed directly to our kitchen!',
      trackTitle: 'Live Order Tracking',
      groupOrderTitle: 'Group Ordering',
    },
  },
  ms: {
    nav: {
      menu: 'Menu',
      reserve: 'Tempahan',
      events: 'Acara',
      heritage: 'Warisan',
      story: 'Kisah Kami',
      bookTable: 'Tempah Meja',
      orderNow: 'Pesan Kini',
      rewards: 'Keahlian',
      cart: 'Troli',
      trackOrder: 'Jejak Pesanan',
      mealBuilder: 'Cadangan Hidangan',
      locations: 'Cawangan',
      management: 'Malay House 360',
    },
    common: {
      loading: 'Memuatkan...',
      save: 'Simpan',
      cancel: 'Batal',
      confirm: 'Sahkan',
      search: 'Cari',
      all: 'Semua',
      addToCart: 'Tambah ke Troli',
      added: 'Ditambah',
      viewAll: 'Lihat Semua',
      learnMore: 'Ketahui Lanjut',
      print: 'Cetak',
      close: 'Tutup',
      demoLabel: 'Data Demo',
      conceptImagery: 'Imej Konsep',
      unavailable: 'Habis',
      guests: 'tetamu',
      perGuest: '/ tetamu',
      subtotal: 'Jumlah Kecil',
      total: 'Jumlah Besar',
      tax: 'Cukai (8%)',
      deliveryFee: 'Caj Penghantaran',
      discount: 'Diskaun',
      status: 'Status',
      branch: 'Cawangan',
    },
    home: {
      exploreMenu: 'Terokai Menu',
      quickDineIn: 'Tempah Meja',
      quickDelivery: 'Penghantaran & Bawa Pulang',
      quickMealBuilder: 'Pembina Hidangan',
      quickEvents: 'Bilik VIP & Acara',
      storyTitle: 'Warisan Tropika Moden',
      storyLead: 'Menghidangkan resipi klasik Malaysia dari Semenanjung hingga Borneo.',
      signatureTitle: 'Hidangan Ikonik',
      signatureSub: 'Dipilih khas daripada dapur kami.',
      categoriesTitle: 'Kategori Menu',
      vipTitle: 'Ruang Makan Peribadi & VIP',
      vipDesc: 'Sesuai untuk jamuan keluarga dan korporat.',
      heritageTitle: 'Terokai 8 Wilayah Kulinari',
      heritageDesc: 'Kuala Lumpur, Penang, Melaka, Sarawak dan banyak lagi.',
      eventsTitle: 'Acara & Katering',
      promoTitle: 'Promosi Bermusim',
      rewardsTitle: 'Malay House Rewards',
      rewardsDesc: 'Kumpul mata ganjaran untuk setiap kunjungan.',
      galleryTitle: 'Galeri Suasana',
      locationsTitle: 'Lokasi Cawangan (Demo)',
      finalCtaTitle: 'Bersedia untuk pengalaman rasa Malaysia?',
      finalCtaDesc: 'Tempah meja anda hari ini.',
      demoNoticeTitle: 'Notis Mod Demo',
      demoNoticeBody: 'Maklumat cawangan dan transaksi ini adalah data simulasi demo.',
    },
    menu: {
      title: 'Menu Malaysia',
      subtitle: 'Koleksi hidangan warisan mengikut resipi piawai.',
      editorialMode: 'Paparan Editorial',
      orderMode: 'Mod Pesanan',
      searchPlaceholder: 'Cari hidangan...',
      signatureOnly: 'Ikonik',
      spicyFilter: 'Tahap Pedas',
      dietaryFilter: 'Diet',
      allergenWarning: 'Peringatan alahan: Dapur mengendalikan kacang tanah, kerang-kerangan dan gluten.',
      pairingsTitle: 'Padanan Disyorkan',
      printMenu: 'Cetak Menu',
      favoritesOnly: 'Kegemaran',
    },
    reserve: {
      title: 'Tempahan Meja',
      subtitle: 'Semakan kekosongan masa nyata.',
      stepBranch: '1. Cawangan & Tarikh',
      stepTime: '2. Masa & Zon',
      stepDetails: '3. Maklumat Tetamu',
      selectZone: 'Pilih Zon',
      indoor: 'Dalam Ruangan',
      outdoor: 'Taman Luar',
      vip: 'Bilik VIP',
      anyZone: 'Mana-mana',
      checkAvailability: 'Semak Kekosongan',
      confirmedTitle: 'Tempahan Direkodkan',
      lookupTitle: 'Semak Tempahan',
      lookupBtn: 'Cari',
    },
    commerce: {
      cartTitle: 'Troli Anda',
      emptyCart: 'Troli kosong.',
      checkoutTitle: 'Pembayaran',
      orderChannel: 'Saluran Pesanan',
      dineInQr: 'QR Meja',
      takeaway: 'Bawa Pulang',
      delivery: 'Penghantaran',
      customerName: 'Nama Penuh',
      phone: 'No. Telefon',
      address: 'Alamat Penghantaran',
      voucherPlaceholder: 'Kod baucar',
      apply: 'Guna',
      placeOrder: 'Hantar Pesanan (Demo)',
      orderConfirmed: 'Pesanan dihantar ke dapur!',
      trackTitle: 'Jejak Pesanan',
      groupOrderTitle: 'Pesanan Berkumpulan',
    },
  },
  zh: {
    nav: {
      menu: '菜单',
      reserve: '预订',
      events: '私宴',
      heritage: '传承',
      story: '品牌故事',
      bookTable: '立即订座',
      orderNow: '在线点餐',
      rewards: '会员',
      cart: '购物车',
      trackOrder: '订单追踪',
      mealBuilder: '智能配餐',
      locations: '分店',
      management: 'Malay House 360',
    },
    common: {
      loading: '加载中...',
      save: '保存',
      cancel: '取消',
      confirm: '确认',
      search: '搜索',
      all: '全部',
      addToCart: '加入购物车',
      added: '已添加',
      viewAll: '查看全部',
      learnMore: '了解更多',
      print: '打印',
      close: '关闭',
      demoLabel: '演示数据',
      conceptImagery: '概念示意图',
      unavailable: '已售罄',
      guests: '位客人',
      perGuest: '/ 位',
      subtotal: '小计',
      total: '总计',
      tax: '税费 (8%)',
      deliveryFee: '配送费',
      discount: '优惠',
      status: '状态',
      branch: '分店',
    },
    home: {
      exploreMenu: '探索菜单',
      quickDineIn: '预订堂食',
      quickDelivery: '外送与自提',
      quickMealBuilder: '智能搭餐',
      quickEvents: '包厢与活动',
      storyTitle: '现代热带传承美学',
      storyLead: '严选慢焙香料，呈现从马来半岛到婆罗洲的经典风味。',
      signatureTitle: '招牌必点',
      signatureSub: '匠心呈现椰浆饭、炒粿条与砂拉越叻沙。',
      categoriesTitle: '美食分类',
      vipTitle: '私人包厢与尊享空间',
      vipDesc: '柚木质感独立包厢，适合家庭聚会与商务宴请。',
      heritageTitle: '探索8大马来西亚风味地区',
      heritageDesc: '吉隆坡、槟城、马六甲、砂拉越等地区特色。',
      eventsTitle: '宴会与企业外烩',
      promoTitle: '当季优惠',
      rewardsTitle: 'Malay House 会员计划',
      rewardsDesc: '消费积分、生日礼遇与电子礼品卡。',
      galleryTitle: '空间与美食影集',
      locationsTitle: '分店地址（示例）',
      finalCtaTitle: '开启您的马来西亚味觉之旅',
      finalCtaDesc: '提前订座，享优选座位与贴心接待。',
      demoNoticeTitle: '演示环境说明',
      demoNoticeBody: '本网站目前为演示模式，不产生真实扣款或虚构认证。',
    },
    menu: {
      title: '马来西亚精选菜单',
      subtitle: '源自标准化食谱的招牌菜、饮品与套餐。',
      editorialMode: '杂志浏览',
      orderMode: '快速点餐',
      searchPlaceholder: '搜索菜名或地区...',
      signatureOnly: '招牌菜',
      spicyFilter: '辣度',
      dietaryFilter: '饮食偏好',
      allergenWarning: '过敏提示：厨房处理花生、贝类及麸质，无法保证绝对零交叉接触。',
      pairingsTitle: '搭配推荐',
      printMenu: '打印菜单',
      favoritesOnly: '我的收藏',
    },
    reserve: {
      title: '智能在线订座',
      subtitle: '实时核验桌位，杜绝重复预订。',
      stepBranch: '1. 选择分店与日期',
      stepTime: '2. 时段与区域',
      stepDetails: '3. 联系人信息',
      selectZone: '选择座位区',
      indoor: '室内大厅',
      outdoor: '花园露台',
      vip: 'VIP 包厢',
      anyZone: '任意可用',
      checkAvailability: '查询空位',
      confirmedTitle: '预订已登记',
      lookupTitle: '查询预订',
      lookupBtn: '查询',
    },
    commerce: {
      cartTitle: '您的购物车',
      emptyCart: '购物车为空。',
      checkoutTitle: '订单结算',
      orderChannel: '取餐方式',
      dineInQr: '扫码堂食',
      takeaway: '到店自提',
      delivery: '外卖配送',
      customerName: '姓名',
      phone: '电话',
      address: '配送地址',
      voucherPlaceholder: '输入优惠码',
      apply: '使用',
      placeOrder: '提交订单（演示）',
      orderConfirmed: '订单已直达后厨！',
      trackTitle: '订单状态追踪',
      groupOrderTitle: '多人拼单',
    },
  },
  ja: {
    nav: {
      menu: 'メニュー',
      reserve: '予約',
      events: '個室・宴会',
      heritage: '食文化',
      story: 'ストーリー',
      bookTable: '席を予約',
      orderNow: 'オンライン注文',
      rewards: '会員',
      cart: 'カート',
      trackOrder: '注文追跡',
      mealBuilder: 'セット提案',
      locations: '店舗',
      management: 'Malay House 360',
    },
    common: {
      loading: '読み込み中...',
      save: '保存',
      cancel: 'キャンセル',
      confirm: '確定',
      search: '検索',
      all: 'すべて',
      addToCart: 'カートに追加',
      added: '追加済み',
      viewAll: 'すべて見る',
      learnMore: '詳しく見る',
      print: '印刷',
      close: '閉じる',
      demoLabel: 'デモデータ',
      conceptImagery: 'コンセプト画像',
      unavailable: '売り切れ',
      guests: '名様',
      perGuest: '/ 名',
      subtotal: '小計',
      total: '合計',
      tax: '消費税 (8%)',
      deliveryFee: '配送料',
      discount: '割引',
      status: 'ステータス',
      branch: '店舗',
    },
    home: {
      exploreMenu: 'メニューを見る',
      quickDineIn: 'レストラン予約',
      quickDelivery: 'デリバリー・持ち帰り',
      quickMealBuilder: '献立ビルダー',
      quickEvents: '個室・イベント',
      storyTitle: 'モダン・トロピカル・ヘリテージ',
      storyLead: 'マレー半島からボルネオまで、伝統のスパイス料理を現代の空間で。',
      signatureTitle: 'シグネチャー料理',
      signatureSub: 'ナシレマ、チャークイティオ、サラワク・ラクサなど。',
      categoriesTitle: 'カテゴリー',
      vipTitle: '個室・VIPルーム',
      vipDesc: 'ご家族のお祝いから接待まで幅広く対応いたします。',
      heritageTitle: 'マレーシア8地域の食文化',
      heritageDesc: 'クアラルンプール、ペナン、マラッカ、サラワクの物語。',
      eventsTitle: 'ケータリング・法人利用',
      promoTitle: '季節のご優待',
      rewardsTitle: 'Malay House Rewards',
      rewardsDesc: 'ご利用ごとにポイントが貯まる会員プログラム。',
      galleryTitle: 'ギャラリー',
      locationsTitle: '店舗一覧（デモ）',
      finalCtaTitle: 'マレーシアの美食体験をご予約ください',
      finalCtaDesc: 'お席を事前に確保し、心地よいおもてなしでお迎えいたします。',
      demoNoticeTitle: 'デモ環境について',
      demoNoticeBody: '本環境はデモンストレーション用であり、実際の課金は発生しません。',
    },
    menu: {
      title: 'メニュー',
      subtitle: '標準レシピに基づく本格マレーシア料理。',
      editorialMode: 'エディトリアル表示',
      orderMode: '注文モード',
      searchPlaceholder: '料理名や地域で検索...',
      signatureOnly: '名物料理',
      spicyFilter: '辛さ',
      dietaryFilter: '食事制限',
      allergenWarning: 'アレルギー注意：ピーナッツ、甲殻類、グルテンを同一キッチンで扱っています。',
      pairingsTitle: 'おすすめの組み合わせ',
      printMenu: 'メニューを印刷',
      favoritesOnly: 'お気に入り',
    },
    reserve: {
      title: 'オンライン予約',
      subtitle: '空席状況をリアルタイムで確認できます。',
      stepBranch: '1. 店舗・日付',
      stepTime: '2. 時間・エリア',
      stepDetails: '3. お客様情報',
      selectZone: 'エリア選択',
      indoor: '室内',
      outdoor: 'テラス',
      vip: 'VIP個室',
      anyZone: '指定なし',
      checkAvailability: '空席を確認',
      confirmedTitle: 'ご予約を承りました',
      lookupTitle: '予約照会',
      lookupBtn: '照会',
    },
    commerce: {
      cartTitle: 'カート',
      emptyCart: 'カートは空です。',
      checkoutTitle: 'お会計',
      orderChannel: '受け取り方法',
      dineInQr: '店内QR',
      takeaway: 'テイクアウト',
      delivery: 'デリバリー',
      customerName: 'お名前',
      phone: '電話番号',
      address: '配送先住所',
      voucherPlaceholder: 'クーポンコード',
      apply: '適用',
      placeOrder: '注文を確定（デモ）',
      orderConfirmed: '注文がキッチンへ送信されました！',
      trackTitle: '注文状況',
      groupOrderTitle: 'グループ注文',
    },
  },
  ko: {
    nav: {
      menu: '메뉴',
      reserve: '예약',
      events: '프라이빗',
      heritage: '헤리티지',
      story: '스토리',
      bookTable: '테이블 예약',
      orderNow: '온라인 주문',
      rewards: '멤버십',
      cart: '장바구니',
      trackOrder: '주문 조회',
      mealBuilder: '밀 빌더',
      locations: '지점',
      management: 'Malay House 360',
    },
    common: {
      loading: '불러오는 중...',
      save: '저장',
      cancel: '취소',
      confirm: '확인',
      search: '검색',
      all: '전체',
      addToCart: '장바구니 담기',
      added: '추가됨',
      viewAll: '전체 보기',
      learnMore: '자세히 보기',
      print: '인쇄',
      close: '닫기',
      demoLabel: '데모 데이터',
      conceptImagery: '콘셉트 이미지',
      unavailable: '품절',
      guests: '명',
      perGuest: '/ 인',
      subtotal: '소계',
      total: '합계',
      tax: '부가세 (8%)',
      deliveryFee: '배달비',
      discount: '할인',
      status: '상태',
      branch: '지점',
    },
    home: {
      exploreMenu: '메뉴 살펴보기',
      quickDineIn: '테이블 예약',
      quickDelivery: '배달 & 포장',
      quickMealBuilder: '맞춤 메뉴 추천',
      quickEvents: 'VIP 룸 & 행사',
      storyTitle: '모던 트로피컬 헤리티지',
      storyLead: '말레이 반도에서 보르네오까지, 느린 불로 완성한 전통 향신료 요리.',
      signatureTitle: '시그니처 메뉴',
      signatureSub: '나시 레막, 차 퀘이 테오, 사라왁 락사 등.',
      categoriesTitle: '메뉴 카테고리',
      vipTitle: '프라이빗 다이닝 & VIP 룸',
      vipDesc: '가족 모임과 비즈니스 접대를 위한 독립된 공간.',
      heritageTitle: '말레이시아 8대 미식 지역',
      heritageDesc: '쿠알라룸푸르, 페낭, 멜라카, 사라왁의 식문화 이야기.',
      eventsTitle: '케이터링 & 기업 행사',
      promoTitle: '시즌 프로모션',
      rewardsTitle: 'Malay House Rewards',
      rewardsDesc: '방문할 때마다 포인트가 적립되는 멤버십 혜택.',
      galleryTitle: '공간 & 다이닝 갤러리',
      locationsTitle: '지점 안내 (데모)',
      finalCtaTitle: '완벽한 말레이시아 다이닝을 예약하세요',
      finalCtaDesc: '미리 예약하시면 편안한 좌석을 준비해 드립니다.',
      demoNoticeTitle: '데모 모드 안내',
      demoNoticeBody: '현재 데모 모드로 운영 중이며 실제 결제가 발생하지 않습니다.',
    },
    menu: {
      title: '말레이시아 메뉴',
      subtitle: '표준 레시피로 조리되는 전통 요리와 음료.',
      editorialMode: '에디토리얼 뷰',
      orderMode: '주문 모드',
      searchPlaceholder: '메뉴명 또는 지역 검색...',
      signatureOnly: '시그니처',
      spicyFilter: '맵기',
      dietaryFilter: '식단',
      allergenWarning: '알레르기 안내: 주방에서 땅콩, 갑각류, 글루텐을 함께 취급합니다.',
      pairingsTitle: '추천 페어링',
      printMenu: '메뉴 인쇄',
      favoritesOnly: '즐겨찾기',
    },
    reserve: {
      title: '스마트 테이블 예약',
      subtitle: '실시간 좌석 확인 및 중복 예약 방지.',
      stepBranch: '1. 지점 및 날짜',
      stepTime: '2. 시간 및 구역',
      stepDetails: '3. 예약자 정보',
      selectZone: '구역 선택',
      indoor: '실내',
      outdoor: '가든 야외',
      vip: 'VIP 룸',
      anyZone: '무관',
      checkAvailability: '좌석 확인',
      confirmedTitle: '예약이 접수되었습니다',
      lookupTitle: '예약 조회',
      lookupBtn: '조회',
    },
    commerce: {
      cartTitle: '장바구니',
      emptyCart: '장바구니가 비어 있습니다.',
      checkoutTitle: '결제',
      orderChannel: '수령 방식',
      dineInQr: '매장 QR',
      takeaway: '포장',
      delivery: '배달',
      customerName: '성함',
      phone: '연락처',
      address: '배달 주소',
      voucherPlaceholder: '할인 코드 입력',
      apply: '적용',
      placeOrder: '주문하기 (데모)',
      orderConfirmed: '주문이 주방으로 전달되었습니다!',
      trackTitle: '주문 추적',
      groupOrderTitle: '그룹 주문',
    },
  },
};
