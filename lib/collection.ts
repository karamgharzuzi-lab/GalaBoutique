import type { Product, ProductVariant } from "./types";
import type { ThemeKey } from "./themes";

export interface CollectionFeature {
  icon: "drape" | "weave" | "leaf";
  title: { en: string; he: string };
  sub: { en: string; he: string };
}

export interface CollectionPiece {
  /** Real Firestore product document ID from https://gala-boutique.vercel.app */
  id: string;
  num: string;
  slug: string;
  theme: ThemeKey;
  isNew: boolean;
  category: "dresses" | "tops" | "suits";
  categoryLabel: { en: string; he: string };
  colourway: { en: string; he: string };
  name: { en: string; he: string };
  /** Exact two words for the giant split backdrop so the piece sits cleanly in the center gap */
  words: { en: [string, string]; he: [string, string] };
  tagline: { en: [string, string]; he: [string, string] };
  description: { en: string; he: string };
  features: [CollectionFeature, CollectionFeature, CollectionFeature];
  price: number;
  salePrice?: number;
  colorHex: string;
  /** Transparent neural cutout PNG of the real boutique photo for the Aero Drift stage */
  image: string;
  /** Original full-scene Firebase Storage boutique photo URL */
  originalImage: string;
  w: number;
  h: number;
  /** Measured alpha bounds [x0, y0, x1, y1] as fractions of image dimensions */
  bbox: [number, number, number, number];
  sizeType: "letters" | "numbers";
  variants: ProductVariant[];
}

function makeVariants(
  color: string,
  colorHex: string,
  price: number,
  sizeType: "letters" | "numbers" = "letters"
): ProductVariant[] {
  const sizes: ProductVariant["size"][] =
    sizeType === "numbers"
      ? ["36", "38", "40", "42", "44"]
      : ["XS", "S", "M", "L", "XL"];
  return sizes.map((size, idx) => ({
    size,
    color,
    colorHex,
    quantity: idx === 2 ? 8 : 5,
    price,
  }));
}

export const GALA_COLLECTION: CollectionPiece[] = [
  {
    id: "p2eZQlrPllqSij1VGYcJ",
    num: "01",
    slug: "glacier",
    theme: "Glacier",
    isNew: false,
    category: "dresses",
    categoryLabel: { en: "DRESSES", he: "שמלות" },
    colourway: { en: "Glacier", he: "תכלת לבן" },
    name: { en: "Glacier Chain", he: "שמלת שרשרת" },
    words: { en: ["Glacier", "Chain"], he: ["שמלת", "שרשרת"] },
    tagline: {
      en: ["Crisp ice-blue print on a flared midi skirt.", "Tailored bodice crafted for sunlit daytime elegance."],
      he: ["הדפס תכלת קפוא בגזרת מידי נשית וזורמת.", "שמלת יום-ערב קלילה מקולקציית גאלה בוטיק."],
    },
    description: {
      en: "Real GalaBoutique Glacier Chain midi dress in cool ice-blue and crisp white with fitted bust and flowing A-line skirt.",
      he: "שמלת שרשרת בגוון תכלת ולבן בגזרת מידי מחמיאה ומעודנת.",
    },
    features: [
      { icon: "drape", title: { en: "Flowing midi cut", he: "גזרת מידי זורמת" }, sub: { en: "SILHOUETTE", he: "גזרה" } },
      { icon: "weave", title: { en: "Ice-blue motif", he: "הדפס תכלת" }, sub: { en: "PRINT", he: "הדפס" } },
      { icon: "leaf", title: { en: "Breathable blend", he: "בד קליל ונושם" }, sub: { en: "COMFORT", he: "נוחות" } },
    ],
    price: 200,
    colorHex: "#94E6FF",
    image: "/images/collection/glacier.png",
    originalImage: "https://firebasestorage.googleapis.com/v0/b/galaboutique-2e3f2.firebasestorage.app/o/products%2F1786016242669_41yv1lmyl5h.jpg?alt=media&token=abed56d5-9c7f-45ee-a082-a311f61b1330",
    w: 1000,
    h: 1269,
    bbox: [0.332, 0.0559, 0.688, 0.963],
    sizeType: "letters",
    variants: makeVariants("לבן", "#94E6FF", 200),
  },
  {
    id: "G0zlQrGTh6Y9mDMZHQcz",
    num: "02",
    slug: "aqua",
    theme: "Aqua",
    isNew: true,
    category: "dresses",
    categoryLabel: { en: "DRESSES", he: "שמלות" },
    colourway: { en: "Aqua", he: "טורקיז עמוק" },
    name: { en: "Aqua Midi", he: "מידי קשירה" },
    words: { en: ["Aqua", "Midi"], he: ["מידי", "קשירה"] },
    tagline: {
      en: ["Square-neck deep lagoon teal with sculpted pleats.", "Structured bodice flowing into effortless movement."],
      he: ["שמלת מידי קשירה בגוון אקווה עמוק ומרשים.", "מחשוף מרובע נקי וחצאית קפלים עשירה."],
    },
    description: {
      en: "GalaBoutique Aqua Midi tie dress featuring a clean square neckline, defined waist, and rich pleated midi skirt.",
      he: "שמלת מידי קשירה בצבע אקווה טורקיז עמוק עם מחשוף מרובע וחצאית מתרחבת.",
    },
    features: [
      { icon: "drape", title: { en: "Pleated drape", he: "קפלים עשירים" }, sub: { en: "SKIRT", he: "חצאית" } },
      { icon: "weave", title: { en: "Square neckline", he: "מחשוף מרובע" }, sub: { en: "TAILORING", he: "גזרה" } },
      { icon: "leaf", title: { en: "Atelier finish", he: "גימור מדויק" }, sub: { en: "CRAFT", he: "אטלייה" } },
    ],
    price: 500,
    colorHex: "#1E6E74",
    image: "/images/collection/aqua.png",
    originalImage: "https://firebasestorage.googleapis.com/v0/b/galaboutique-2e3f2.firebasestorage.app/o/products%2F1781975539910_ttp93pozxd.jpg?alt=media&token=366c3b57-0d54-4b76-a1be-0eebd9170508",
    w: 896,
    h: 1300,
    bbox: [0.2734, 0.0415, 0.6931, 1.0],
    sizeType: "letters",
    variants: makeVariants("Aqua", "#1E6E74", 500),
  },
  {
    id: "bINvFdmyUmFZvBKlhAmw",
    num: "03",
    slug: "olive",
    theme: "Olive",
    isNew: false,
    category: "dresses",
    categoryLabel: { en: "DRESSES", he: "שמלות" },
    colourway: { en: "Olive", he: "ירוק זית" },
    name: { en: "Olive Spring", he: "שמלת אביב" },
    words: { en: ["Olive", "Spring"], he: ["שמלת", "אביב"] },
    tagline: {
      en: ["Luminous olive-green satin with lace-up corset back.", "Rich metallic sheen tailored for evening celebrations."],
      he: ["סאטן ירוק זית מבריק עם קשירת מחוך בגב.", "גזרת מידי יוקרתית המדגישה את המותן."],
    },
    description: {
      en: "GalaBoutique Olive Spring evening dress crafted in lustrous olive satin with a sculpted bodice and flowing flared skirt.",
      he: "שמלת אביב מסאטן ירוק זית זוהר עם גב קשירה וחצאית מידי חגיגית.",
    },
    features: [
      { icon: "drape", title: { en: "Lustrous satin", he: "סאטן מבריק" }, sub: { en: "FABRIC", he: "בד" } },
      { icon: "weave", title: { en: "Corset back tie", he: "קשירת מחוך" }, sub: { en: "DETAIL", he: "גימור" } },
      { icon: "leaf", title: { en: "Evening poise", he: "לוק ערב" }, sub: { en: "OCCASION", he: "אירוע" } },
    ],
    price: 500,
    colorHex: "#3F5E0F",
    image: "/images/collection/olive.png",
    originalImage: "https://firebasestorage.googleapis.com/v0/b/galaboutique-2e3f2.firebasestorage.app/o/products%2F1786015719620_ukovhr3k6q.jpg?alt=media&token=684d622b-8431-47ad-bdb1-8d6a5de7f2fb",
    w: 565,
    h: 1300,
    bbox: [0.154, 0.0, 1.0, 0.8777],
    sizeType: "letters",
    variants: makeVariants("ירוק זית", "#3F5E0F", 500),
  },
  {
    id: "dQuAr0KD3o80Ehu06NL5",
    num: "04",
    slug: "volt",
    theme: "Volt",
    isNew: false,
    category: "suits",
    categoryLabel: { en: "SUITS", he: "חליפות" },
    colourway: { en: "Volt", he: "ליים בהיר" },
    name: { en: "Volt Suit", he: "חליפת חגורות" },
    words: { en: ["Volt", "Suit"], he: ["חליפת", "חגורות"] },
    tagline: {
      en: ["Tailored sleeveless vest with twin statement waist belts.", "Sharp architectural lines in electric lemon-volt."],
      he: ["חליפת וסט מחויטת עם חגורה כפולה במותן.", "נוכחות מדויקת בצבע ליים רענן ובולט."],
    },
    description: {
      en: "GalaBoutique Volt Belted Suit featuring a structured lapel vest, gold-buckle double belt, and matching tailored trousers.",
      he: "חליפת חגורות מחויטת הכוללת וסט דשים, חגורה כפולה ומכנסיים תואמים.",
    },
    features: [
      { icon: "drape", title: { en: "Tailored crepe", he: "קרפ מחויט" }, sub: { en: "FABRIC", he: "בד" } },
      { icon: "weave", title: { en: "Double belt waist", he: "חגורה כפולה" }, sub: { en: "DETAIL", he: "גימור" } },
      { icon: "leaf", title: { en: "2-piece set", he: "סט שני חלקים" }, sub: { en: "ENSEMBLE", he: "חליפה" } },
    ],
    price: 300,
    colorHex: "#C8F04A",
    image: "/images/collection/volt.png",
    originalImage: "https://firebasestorage.googleapis.com/v0/b/galaboutique-2e3f2.firebasestorage.app/o/products%2F1781203222235_e7n42vlto5.jpg?alt=media&token=8072e81d-d2b2-4c49-bf95-700c3b91226c",
    w: 533,
    h: 1300,
    bbox: [0.197, 0.0069, 0.9756, 1.0],
    sizeType: "numbers",
    variants: makeVariants("Volt", "#C8F04A", 300, "numbers"),
  },
  {
    id: "55xrAIVOG6Ftv3VTbx0Q",
    num: "05",
    slug: "sandstone",
    theme: "Sandstone",
    isNew: false,
    category: "suits",
    categoryLabel: { en: "SUITS", he: "חליפות" },
    colourway: { en: "Sandstone", he: "בז׳ חולות" },
    name: { en: "Class Suit", he: "חליפת קלאס" },
    words: { en: ["Class", "Suit"], he: ["חליפת", "קלאס"] },
    tagline: {
      en: ["Warm sandstone tailored waistcoat over wide trousers.", "Minimalist luxury that moves effortlessly day to night."],
      he: ["חליפת קלאס בגוון בז׳ חם עם וסט ומכנסיים רחבים.", "מינימליזם יוקרתי בגזרה נקייה ומדויקת."],
    },
    description: {
      en: "GalaBoutique Class Suit in warm sandstone beige with cropped button vest and high-waisted wide-leg tailored trousers.",
      he: "חליפת קלאס בגוון אבן חול הכוללת וסט מחויט ומכנסיים רחבים בגזרה גבוהה.",
    },
    features: [
      { icon: "drape", title: { en: "Fluid suiting", he: "בד חליפות רך" }, sub: { en: "FABRIC", he: "בד" } },
      { icon: "weave", title: { en: "Wide-leg drape", he: "מכנס רחב" }, sub: { en: "SILHOUETTE", he: "גזרה" } },
      { icon: "leaf", title: { en: "Timeless beige", he: "בז׳ קלאסי" }, sub: { en: "PALETTE", he: "גוון" } },
    ],
    price: 300,
    colorHex: "#D2A47A",
    image: "/images/collection/sandstone.png",
    originalImage: "https://firebasestorage.googleapis.com/v0/b/galaboutique-2e3f2.firebasestorage.app/o/products%2F1781204605750_ln1jitkgfqd.jpg?alt=media&token=2a2a8541-7899-4093-a3c4-b6c998634c43",
    w: 848,
    h: 1264,
    bbox: [0.3349, 0.0902, 0.6616, 0.9676],
    sizeType: "numbers",
    variants: makeVariants("Sandstone", "#D2A47A", 300, "numbers"),
  },
  {
    id: "pgrsn63pKwxQfefEjHuO",
    num: "06",
    slug: "ember",
    theme: "Ember",
    isNew: false,
    category: "dresses",
    categoryLabel: { en: "DRESSES", he: "שמלות" },
    colourway: { en: "Ember", he: "כתום ורוד" },
    name: { en: "Ember Ruched", he: "שמלת כיווץ" },
    words: { en: ["Ember", "Ruched"], he: ["שמלת", "כיווץ"] },
    tagline: {
      en: ["Sculpted one-shoulder copper satin with beaded trim.", "Hand-ruched silhouette made to glow under evening lights."],
      he: ["שמלת כתף אחת בסאטן נחושת עם כיווצים מפוסלים.", "עיטור חרוזים בכתף ושובל אסימטרי מחמיא."],
    },
    description: {
      en: "Signature GalaBoutique Ember Ruched one-shoulder satin dress with hand-beaded shoulder detail and asymmetric ruffled hem.",
      he: "שמלת כיווץ יוקרתית בגוון כתום-ורוד עם כתף מעוטרת חרוזים וכיווצים לכל האורך.",
    },
    features: [
      { icon: "drape", title: { en: "Copper silk sheen", he: "סאטן נחושת" }, sub: { en: "FABRIC", he: "בד" } },
      { icon: "weave", title: { en: "Full body ruching", he: "כיווצים מפוסלים" }, sub: { en: "DRAPE", he: "גזרה" } },
      { icon: "leaf", title: { en: "Beaded shoulder", he: "כתף משובצת" }, sub: { en: "ATELIER", he: "גימור" } },
    ],
    price: 500,
    colorHex: "#FF8A7D",
    image: "/images/collection/ember.png",
    originalImage: "https://firebasestorage.googleapis.com/v0/b/galaboutique-2e3f2.firebasestorage.app/o/products%2F1781976296059_nv35ab60mo.jpg?alt=media&token=5bc82d2e-b8e7-4df1-91c5-ee9d4b367267",
    w: 709,
    h: 1106,
    bbox: [0.0889, 0.0, 0.8815, 1.0],
    sizeType: "letters",
    variants: makeVariants("כתום ורוד", "#FF8A7D", 500),
  },
  {
    id: "8hNo1QoqI2hksI0ihpYc",
    num: "07",
    slug: "coral",
    theme: "Coral",
    isNew: true,
    category: "dresses",
    categoryLabel: { en: "DRESSES", he: "שמלות" },
    colourway: { en: "Coral", he: "אדום אלמוג" },
    name: { en: "Coral Satin", he: "שמלת סטאן" },
    words: { en: ["Coral", "Satin"], he: ["שמלת", "סטאן"] },
    tagline: {
      en: ["Liquid coral-crimson cowl halter with tulip hem.", "Draped satin crafted to turn heads at every gala."],
      he: ["שמלת סטאן אדום אלמוג עם מחשוף קולר נשפך.", "גזרת מעטפת מפוסלת לערבי גאלה ואירועים."],
    },
    description: {
      en: "GalaBoutique Coral Satin halter midi dress with a liquid cowl neckline, waist gathering, and sculpted tulip skirt.",
      he: "שמלת סטאן קולר בגוון אדום אלמוג עז עם מחשוף רך וחצאית מעטפת מחטבת.",
    },
    features: [
      { icon: "drape", title: { en: "Liquid satin", he: "סטאן נוזלי" }, sub: { en: "FABRIC", he: "בד" } },
      { icon: "weave", title: { en: "Cowl halter neck", he: "מחשוף קולר" }, sub: { en: "NECKLINE", he: "מחשוף" } },
      { icon: "leaf", title: { en: "Tulip wrap hem", he: "גזרת מעטפת" }, sub: { en: "SILHOUETTE", he: "גזרה" } },
    ],
    price: 400,
    colorHex: "#E9705F",
    image: "/images/collection/coral.png",
    originalImage: "https://firebasestorage.googleapis.com/v0/b/galaboutique-2e3f2.firebasestorage.app/o/products%2F1781018874737_h1g53w6gqik.jpg?alt=media&token=7d18e5d1-e230-4e5d-9a63-2e02ef75b7c1",
    w: 658,
    h: 1300,
    bbox: [0.0, 0.0, 0.8161, 1.0],
    sizeType: "letters",
    variants: makeVariants("Coral", "#E9705F", 400),
  },
  {
    id: "mjvum2oDhqjWTSl5LuFY",
    num: "08",
    slug: "rose",
    theme: "Rose",
    isNew: true,
    category: "dresses",
    categoryLabel: { en: "DRESSES", he: "שמלות" },
    colourway: { en: "Rose", he: "ורוד פודרה" },
    name: { en: "Rose Collar", he: "מיני קולאר" },
    words: { en: ["Rose", "Collar"], he: ["מיני", "קולאר"] },
    tagline: {
      en: ["Blush-rose strapless mini framed by a chic neck choker.", "Clean tailored structure for modern cocktail nights."],
      he: ["שמלת מיני קולאר ורוד פודרה עם צווארון תואם.", "קווים נקיים ויוקרתיים לאירועי קוקטייל."],
    },
    description: {
      en: "GalaBoutique Rose Collar mini dress in soft petal pink featuring a strapless sculpted silhouette and matching collar band.",
      he: "שמלת מיני קולאר בגוון ורוד בייבי עם גזרת סטרפלס מחמיאה וקולר צוואר מעוצב.",
    },
    features: [
      { icon: "drape", title: { en: "Structured twill", he: "בד מחזיק" }, sub: { en: "FABRIC", he: "בד" } },
      { icon: "weave", title: { en: "Signature choker", he: "קולר תואם" }, sub: { en: "COLLAR", he: "צווארון" } },
      { icon: "leaf", title: { en: "Cocktail mini", he: "מיני קוקטייל" }, sub: { en: "FIT", he: "גזרה" } },
    ],
    price: 300,
    colorHex: "#FFA8B8",
    image: "/images/collection/rose.png",
    originalImage: "https://firebasestorage.googleapis.com/v0/b/galaboutique-2e3f2.firebasestorage.app/o/products%2F1781020274475_jrd1ac23kk.jpg?alt=media&token=26a2bf87-25c3-4d36-a64f-89e215daa9df",
    w: 762,
    h: 1163,
    bbox: [0.231, 0.0851, 0.685, 1.0],
    sizeType: "letters",
    variants: makeVariants("ורוד", "#FFA8B8", 300),
  },
  {
    id: "1jYJk6DHumC93CKmtE9Q",
    num: "09",
    slug: "burgundy",
    theme: "Burgundy",
    isNew: false,
    category: "dresses",
    categoryLabel: { en: "DRESSES", he: "שמלות" },
    colourway: { en: "Burgundy", he: "בורדו יין" },
    name: { en: "Ruby Maxi", he: "מקסי קולאר" },
    words: { en: ["Ruby", "Maxi"], he: ["מקסי", "קולאר"] },
    tagline: {
      en: ["Deep wine-burgundy column gown with dramatic side slit.", "Matching draped chiffon scarf for red-carpet presence."],
      he: ["שמלת מקסי קולאר בבורדו יין עמוק עם שסע מרשים.", "צעיף שיפון תואם להופעת ערב בלתי נשכחת."],
    },
    description: {
      en: "GalaBoutique Ruby Maxi gown in deep wine burgundy with a matching neck scarf drape and sleek high leg slit.",
      he: "שמלת מקסי קולאר בבורדו עמוק עם צעיף תואם ושסע צד אלגנטי.",
    },
    features: [
      { icon: "drape", title: { en: "Fluid evening jersey", he: "בד ערב זורם" }, sub: { en: "FABRIC", he: "בד" } },
      { icon: "weave", title: { en: "Matching scarf", he: "צעיף קולר" }, sub: { en: "STYLING", he: "עיצוב" } },
      { icon: "leaf", title: { en: "High side slit", he: "שסע צד" }, sub: { en: "SILHOUETTE", he: "גזרה" } },
    ],
    price: 300,
    colorHex: "#8E3446",
    image: "/images/collection/burgundy.png",
    originalImage: "https://firebasestorage.googleapis.com/v0/b/galaboutique-2e3f2.firebasestorage.app/o/products%2F1781975416771_bpk1qmycxfv.jpg?alt=media&token=e9d6d5b9-21ce-4b75-a6d4-4c62519fedc7",
    w: 704,
    h: 1274,
    bbox: [0.3011, 0.1915, 0.7287, 1.0],
    sizeType: "letters",
    variants: makeVariants("Burgundy", "#8E3446", 300),
  },
  {
    id: "gNdKwH2y010UfYU520HZ",
    num: "10",
    slug: "lavender",
    theme: "Lavender",
    isNew: false,
    category: "tops",
    categoryLabel: { en: "TOPS", he: "חולצות" },
    colourway: { en: "Orchid", he: "ורוד סחלב" },
    name: { en: "Orchid Top", he: "חולצת כתף" },
    words: { en: ["Orchid", "Top"], he: ["חולצת", "כתף"] },
    tagline: {
      en: ["Asymmetric off-shoulder drape in luminous orchid.", "Effortless Riviera polish paired with tailored ivory."],
      he: ["חולצת כתף אסימטרית בגוון ורוד סחלב זוהר.", "שיק קייצי קליל שמתאים למכנס מחויט או ג׳ינס."],
    },
    description: {
      en: "GalaBoutique off-shoulder draped top in vivid orchid pink (also available in crisp white) with soft ruched waist.",
      he: "חולצת כתף אחת מבד רך בגוון ורוד סחלב או לבן קלאסי.",
    },
    features: [
      { icon: "drape", title: { en: "Soft stretch knit", he: "בד רך וגמיש" }, sub: { en: "FABRIC", he: "בד" } },
      { icon: "weave", title: { en: "Off-shoulder cut", he: "חיתוך כתף" }, sub: { en: "SILHOUETTE", he: "גזרה" } },
      { icon: "leaf", title: { en: "2 colourways", he: "2 גוונים" }, sub: { en: "OPTIONS", he: "מבחר" } },
    ],
    price: 50,
    colorHex: "#FD9EFF",
    image: "/images/collection/lavender.png",
    originalImage: "https://firebasestorage.googleapis.com/v0/b/galaboutique-2e3f2.firebasestorage.app/o/products%2F1786016931154_4drvgbgapyr.jpg?alt=media&token=bd87d22c-c8c8-4899-9940-cc0d0ce0d8cc",
    w: 750,
    h: 1280,
    bbox: [0.084, 0.0633, 1.0, 1.0],
    sizeType: "letters",
    variants: [
      ...makeVariants("#FF00FF", "#FD9EFF", 50),
      ...makeVariants("לבן", "#FFFFFF", 50),
    ],
  },
  {
    id: "4uLNhQ2wOu3utmszxshk",
    num: "11",
    slug: "navy",
    theme: "Navy",
    isNew: false,
    category: "suits",
    categoryLabel: { en: "SUITS", he: "חליפות" },
    colourway: { en: "Navy", he: "ג׳ינס כהה" },
    name: { en: "Indigo Suit", he: "חליפת גינז" },
    words: { en: ["Indigo", "Suit"], he: ["חליפת", "גינז"] },
    tagline: {
      en: ["Deep indigo denim-tailored vest with gold buttons.", "Cinched waist tie and sleek full-length trousers."],
      he: ["חליפת ג׳ינס כהה מחויטת עם כפתורי זהב וחגורה.", "גזרה גבוהה ומחטבת ללוק עוצמתי ונקי."],
    },
    description: {
      en: "GalaBoutique Indigo Tailored Suit in deep midnight denim with belted sleeveless vest, gold buttons, and straight trousers.",
      he: "חליפת גינז בגוון כחול נייבי כהה עם וסט קשירה, כפתורי זהב ומכנסיים ישרים.",
    },
    features: [
      { icon: "drape", title: { en: "Tailored indigo", he: "דנים מחויט" }, sub: { en: "FABRIC", he: "בד" } },
      { icon: "weave", title: { en: "Gold accent trim", he: "כפתורי זהב" }, sub: { en: "HARDWARE", he: "גימור" } },
      { icon: "leaf", title: { en: "Belted waist", he: "חגורת מותן" }, sub: { en: "FIT", he: "גזרה" } },
    ],
    price: 300,
    colorHex: "#2B3875",
    image: "/images/collection/navy.png",
    originalImage: "https://firebasestorage.googleapis.com/v0/b/galaboutique-2e3f2.firebasestorage.app/o/products%2F1782983901781_4lfqyoyvj8n.jpg?alt=media&token=88ec5bf9-e24a-4175-96e3-f42dedebd29d",
    w: 648,
    h: 1229,
    bbox: [0.1142, 0.1131, 0.6219, 1.0],
    sizeType: "numbers",
    variants: makeVariants("גינס כהה", "#2B3875", 300, "numbers"),
  },
  {
    id: "bGgb20wQNWFgZnxAmvEW",
    num: "12",
    slug: "panda",
    theme: "Panda",
    isNew: true,
    category: "dresses",
    categoryLabel: { en: "DRESSES", he: "שמלות" },
    colourway: { en: "Mono", he: "שחור לבן" },
    name: { en: "Naya Mono", he: "שמלת נאיה" },
    words: { en: ["Naya", "Mono"], he: ["שמלת", "נאיה"] },
    tagline: {
      en: ["Ivory & obsidian botanical embroidery with black piping.", "GalaBoutique's signature structured square-neck midi."],
      he: ["שמלת נאיה בשחור ולבן עם הדפס בוטני וקונטרסט נקי.", "גזרת מחוך מחמיאה וחצאית מידי אלגנטית."],
    },
    description: {
      en: "Signature GalaBoutique Naya Monochrome midi dress featuring black botanical motifs on ivory with crisp black contrast piping.",
      he: "שמלת נאיה האייקונית בשחור ולבן עם הדפס בוטני, פסים מחטבים ומחשוף מרובע.",
    },
    features: [
      { icon: "drape", title: { en: "Botanical print", he: "הדפס בוטני" }, sub: { en: "MOTIF", he: "הדפס" } },
      { icon: "weave", title: { en: "Contrast piping", he: "פסים מחטבים" }, sub: { en: "TAILORING", he: "גזרה" } },
      { icon: "leaf", title: { en: "Boutique icon", he: "אייקון הבוטיק" }, sub: { en: "SIGNATURE", he: "חתימה" } },
    ],
    price: 280,
    colorHex: "#151515",
    image: "/images/collection/panda.png",
    originalImage: "https://firebasestorage.googleapis.com/v0/b/galaboutique-2e3f2.firebasestorage.app/o/products%2F1786017048064_9ox97xb75bs.jpg?alt=media&token=c92e2287-3f54-485c-b0cf-64587d6c4e03",
    w: 729,
    h: 1280,
    bbox: [0.1317, 0.082, 0.6831, 0.9922],
    sizeType: "letters",
    variants: makeVariants("לבן", "#FFFFFF", 280),
  },
];

export const START_INDEX = 5; // #06 Ember — שמלת כיווץ (Ember Ruched)

export function collectionPieceToProduct(piece: CollectionPiece): Product {
  return {
    id: piece.id,
    name: piece.name,
    description: piece.description,
    category: piece.category,
    sizeType: piece.sizeType,
    images: [piece.originalImage],
    variants: piece.variants,
    isBestSeller: true,
    isSpecialOffer: Boolean(piece.salePrice),
  };
}

export function findCollectionPiece(idOrSlug: string): CollectionPiece | undefined {
  return GALA_COLLECTION.find((p) => p.id === idOrSlug || p.slug === idOrSlug);
}

/** Shared container aspect ratio = largest cropped piece aspect ratio of all 12 */
export function getSharedBoxAr(pieces: CollectionPiece[] = GALA_COLLECTION): number {
  let maxAr = 0.55;
  for (const p of pieces) {
    const bw = p.bbox[2] - p.bbox[0];
    const bh = p.bbox[3] - p.bbox[1];
    const ar = (bw * p.w) / (bh * p.h);
    if (ar > maxAr) maxAr = ar;
  }
  return maxAr;
}
