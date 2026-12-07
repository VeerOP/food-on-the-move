import productCorn from "@/assets/product-corn-main.webp";
import productJowar from "@/assets/product-jowar-main.webp";
import productQuinoa from "@/assets/product-quinoa-main.webp";
import productMultigrain from "@/assets/product-multigrain-main.webp";
import coffeeWalnutCookies from "@/assets/coffee-walnut-cookies.webp";
import doubleChocolateCookies from "@/assets/double-chocolate-cookies.webp";
import vanillaChocolateCookies from "@/assets/vanilla-chocolate-cookies.webp";
import almondSticks from "@/assets/almond-sticks.webp";
import oatsSticks from "@/assets/oats-sticks.webp";
import chocochipsSticks from "@/assets/chocochips-sticks.webp";
import bajraJaggeryCookies from "@/assets/bajra-jaggery-cookies.webp";
import nachniJaggeryCookies from "@/assets/nachni-jaggery-cookies.webp";
import jowaarJaggeryCookies from "@/assets/jowaar-jaggery-cookies.webp";
import multigrainJaggeryCookies from "@/assets/multigrain-jaggery-cookies.webp";
import kunafaImg from "@/assets/kunafa.webp";
import milletBaklavaImg from "@/assets/millet-baklava.webp";
import hamperClassic from "@/assets/hamper-classic.webp";
import hamperFitness from "@/assets/hamper-fitness.webp";
import hamperParty from "@/assets/hamper-party.webp";
import heroAllProducts from "@/assets/hero-all-products.webp";

export type HamperSectionKind =
  | "cookies"
  | "millet_cookies"
  | "sticks"
  | "puffs"
  | "sweets"
  | "jute_bag";

export type HamperOptionItem = {
  slug: string;
  name: string;
  shortName: string;
  flavourNote: string;
  hamperMrp: number;
  image: string;
};

export type HamperSectionSpec = {
  id: string;
  kind: HamperSectionKind;
  title: string;
  subtitle: string;
  requiredQty: number;
  mode: "pick" | "all_fixed" | "included";
  defaultSelections: Record<string, number>;
};

export type GiftingHamper = {
  number: string; // "01" .. "12"
  slug: string;
  name: string;
  tagline: string;
  totalItems: number;
  offerPrice: number;
  mrpMin: number;
  mrpMax: number;
  mrpDisplay: string;
  saveDisplay: string;
  image: string;
  contentsBullets: string[];
  sections: HamperSectionSpec[];
};

export const JUTE_BAG_OPTION: HamperOptionItem = {
  slug: "window-jute-bag",
  name: "Window Jute Bag",
  shortName: "Window Jute Bag",
  flavourNote: "Reusable textured jute gift bag with clear display window",
  hamperMrp: 120,
  image: hamperClassic,
};

export const HAMPER_FLAVOUR_OPTIONS: Record<HamperSectionKind, HamperOptionItem[]> = {
  puffs: [
    {
      slug: "woh-corn-thi",
      name: "Woh Corn Thi",
      shortName: "Woh Corn Thi",
      flavourNote: "Tomato and Cheese • ₹60",
      hamperMrp: 60,
      image: productCorn,
    },
    {
      slug: "yeh-jowaari-hai-deewani",
      name: "Yeh Jowaari Hain Deewani",
      shortName: "Yeh Jowaari Hain Deewani",
      flavourNote: "Tikka Twist • ₹70",
      hamperMrp: 70,
      image: productJowar,
    },
    {
      slug: "quinoa-se-quinoa-tak",
      name: "Quinoa se Quinoa Tak",
      shortName: "Quinoa se Quinoa Tak",
      flavourNote: "Chat Bomb • ₹70",
      hamperMrp: 70,
      image: productQuinoa,
    },
    {
      slug: "hum-saath-saath-hai",
      name: "Hum Saath Saath Hain",
      shortName: "Hum Saath Saath Hain",
      flavourNote: "Creamy Onion Delight • ₹70",
      hamperMrp: 70,
      image: productMultigrain,
    },
  ],
  cookies: [
    {
      slug: "vanilla-chocolate-cookies",
      name: "Vanilla Chocolate Cookies",
      shortName: "Vanilla Chocolate",
      flavourNote: "Classic Butter & Choco Chips • ₹340",
      hamperMrp: 340,
      image: vanillaChocolateCookies,
    },
    {
      slug: "double-chocolate-cookies",
      name: "Double Chocolate Cookies",
      shortName: "Double Chocolate",
      flavourNote: "Rich Cocoa & Choco Chips • ₹340",
      hamperMrp: 340,
      image: doubleChocolateCookies,
    },
    {
      slug: "coffee-walnut-cookies",
      name: "Coffee Walnut Cookies",
      shortName: "Coffee Walnut",
      flavourNote: "Roasted Coffee & Californian Walnuts • ₹340",
      hamperMrp: 340,
      image: coffeeWalnutCookies,
    },
  ],
  sticks: [
    {
      slug: "almond-sticks",
      name: "Almond Sticks",
      shortName: "Almond Sticks",
      flavourNote: "Baked with Real Almonds • ₹340",
      hamperMrp: 340,
      image: almondSticks,
    },
    {
      slug: "oats-sticks",
      name: "Oats Sticks",
      shortName: "Oats Sticks",
      flavourNote: "Crispy Rolled Oats & Chia • ₹340",
      hamperMrp: 340,
      image: oatsSticks,
    },
    {
      slug: "chocochips-sticks",
      name: "ChocoChips Sticks",
      shortName: "Chocochips Sticks",
      flavourNote: "Loaded with Rich Choco Chips • ₹340",
      hamperMrp: 340,
      image: chocochipsSticks,
    },
  ],
  millet_cookies: [
    {
      slug: "bajra-jaggery-cookies",
      name: "Bajra Jaggery Cookies",
      shortName: "Bajra Jaggery",
      flavourNote: "Pearl Millet & Pure Jaggery • ₹340",
      hamperMrp: 340,
      image: bajraJaggeryCookies,
    },
    {
      slug: "nachni-jaggery-cookies",
      name: "Nachni Jaggery Cookies",
      shortName: "Nachni Jaggery",
      flavourNote: "Ragi Finger Millet & Jaggery • ₹340",
      hamperMrp: 340,
      image: nachniJaggeryCookies,
    },
    {
      slug: "jowaar-jaggery-cookies",
      name: "Jowaar Jaggery Cookies",
      shortName: "Jowaar Jaggery",
      flavourNote: "Wholesome Sorghum & Jaggery • ₹340",
      hamperMrp: 340,
      image: jowaarJaggeryCookies,
    },
    {
      slug: "multigrain-jaggery-cookies",
      name: "Multigrain Jaggery Cookies",
      shortName: "Multigrain Jaggery",
      flavourNote: "Multi-Millet Blend & Jaggery • ₹340",
      hamperMrp: 340,
      image: multigrainJaggeryCookies,
    },
  ],
  sweets: [
    {
      slug: "kunafa",
      name: "Kunafa (4 pieces)",
      shortName: "Kunafa",
      flavourNote: "4 pieces box • Traditional & Crispy • ₹250",
      hamperMrp: 250,
      image: kunafaImg,
    },
    {
      slug: "millet-baklava",
      name: "Assorted Baklava (4 pieces)",
      shortName: "Assorted Baklava",
      flavourNote: "4 pieces box • Millets, Honey & Pistachio • ₹250",
      hamperMrp: 250,
      image: milletBaklavaImg,
    },
  ],
  jute_bag: [JUTE_BAG_OPTION],
};

function makeCookieSection(requiredQty: number): HamperSectionSpec {
  return {
    id: "cookies",
    kind: "cookies",
    title: requiredQty === 1 ? "Cookie Jar" : `Cookie Jars (${requiredQty})`,
    subtitle:
      requiredQty === 1
        ? "Choose any 1 Cookie Jar flavour (₹340 each)"
        : `Choose any ${requiredQty} Cookie Jar flavours (mix or match, ₹340 each)`,
    requiredQty,
    mode: "pick",
    defaultSelections:
      requiredQty === 2
        ? { "coffee-walnut-cookies": 1, "double-chocolate-cookies": 1 }
        : { "coffee-walnut-cookies": 1 },
  };
}

function makeMilletSection(): HamperSectionSpec {
  return {
    id: "millet_cookies",
    kind: "millet_cookies",
    title: "Millet Jaggery Cookie Jar",
    subtitle: "Choose any 1 Millet Jaggery Cookie flavour (₹340 each)",
    requiredQty: 1,
    mode: "pick",
    defaultSelections: { "bajra-jaggery-cookies": 1 },
  };
}

function makeSticksSection(): HamperSectionSpec {
  return {
    id: "sticks",
    kind: "sticks",
    title: "Sticks Jar",
    subtitle: "Choose any 1 Crunchy Sticks flavour (₹340 each)",
    requiredQty: 1,
    mode: "pick",
    defaultSelections: { "chocochips-sticks": 1 },
  };
}

function makePuffSection(requiredQty: number, mode: "pick" | "all_fixed" = "pick"): HamperSectionSpec {
  if (mode === "all_fixed") {
    return {
      id: "puffs",
      kind: "puffs",
      title: "FOMO Puff Packets (All 4 Flavours)",
      subtitle: "All 4 Food On The Move puff flavours — 1 of each included",
      requiredQty: 4,
      mode: "all_fixed",
      defaultSelections: {
        "woh-corn-thi": 1,
        "yeh-jowaari-hai-deewani": 1,
        "quinoa-se-quinoa-tak": 1,
        "hum-saath-saath-hai": 1,
      },
    };
  }
  return {
    id: "puffs",
    kind: "puffs",
    title: requiredQty === 1 ? "FOMO Puff Packet" : `FOMO Puff Packets (${requiredQty})`,
    subtitle:
      requiredQty === 1
        ? "Choose any 1 Food On The Move puff flavour (₹60–₹70)"
        : `Choose any ${requiredQty} Food On The Move puff packets (mix or match)`,
    requiredQty,
    mode: "pick",
    defaultSelections:
      requiredQty === 2
        ? { "woh-corn-thi": 1, "yeh-jowaari-hai-deewani": 1 }
        : { "woh-corn-thi": 1 },
  };
}

function makeSweetSection(): HamperSectionSpec {
  return {
    id: "sweets",
    kind: "sweets",
    title: "Kunafa or Baklava (4 Pieces Box)",
    subtitle: "Choose either 1 box of Kunafa or 1 box of Assorted Baklava (₹250)",
    requiredQty: 1,
    mode: "pick",
    defaultSelections: { kunafa: 1 },
  };
}

function makeJuteBagSection(): HamperSectionSpec {
  return {
    id: "jute_bag",
    kind: "jute_bag",
    title: "Window Jute Bag",
    subtitle: "1 signature window jute gift bag included in every hamper (₹120 MRP)",
    requiredQty: 1,
    mode: "included",
    defaultSelections: { "window-jute-bag": 1 },
  };
}

export const GIFTING_EDIT_HAMPERS: GiftingHamper[] = [
  {
    number: "01",
    slug: "hamper-chhoti-si-khushi",
    name: "Chhoti Si Khushi",
    tagline: "3 Items • Puff + Sweet Box + Window Jute Bag",
    totalItems: 3,
    offerPrice: 400,
    mrpMin: 430,
    mrpMax: 440,
    mrpDisplay: "₹430–440",
    saveDisplay: "7.0–9.1%",
    image: hamperClassic,
    contentsBullets: [
      "Any 1 Food On The Move puff packet",
      "Kunafa or Baklava — 1 box of 4 pieces",
      "1 window jute bag",
    ],
    sections: [makePuffSection(1), makeSweetSection(), makeJuteBagSection()],
  },
  {
    number: "02",
    slug: "hamper-dil-chahta-crunch",
    name: "Dil Chahta Crunch",
    tagline: "3 Items • Cookie Jar + Puff + Window Jute Bag",
    totalItems: 3,
    offerPrice: 490,
    mrpMin: 520,
    mrpMax: 530,
    mrpDisplay: "₹520–530",
    saveDisplay: "5.8–7.5%",
    image: hamperClassic,
    contentsBullets: [
      "Any 1 cookie jar",
      "Any 1 Food On The Move puff packet",
      "1 window jute bag",
    ],
    sections: [makeCookieSection(1), makePuffSection(1), makeJuteBagSection()],
  },
  {
    number: "03",
    slug: "hamper-andaaz-apna-snack",
    name: "Andaaz Apna Snack",
    tagline: "4 Items • Cookie Jar + 2 Puffs + Window Jute Bag",
    totalItems: 4,
    offerPrice: 550,
    mrpMin: 580,
    mrpMax: 600,
    mrpDisplay: "₹580–600",
    saveDisplay: "5.2–8.3%",
    image: hamperClassic,
    contentsBullets: [
      "Any 1 cookie jar",
      "Any 2 Food On The Move puff packets",
      "1 window jute bag",
    ],
    sections: [makeCookieSection(1), makePuffSection(2), makeJuteBagSection()],
  },
  {
    number: "04",
    slug: "hamper-kabhi-cookies-kabhi-crunch",
    name: "Kabhi Cookies Kabhi Crunch",
    tagline: "4 Items • Cookie + Puff + Sweet Box + Jute Bag",
    totalItems: 4,
    offerPrice: 690,
    mrpMin: 770,
    mrpMax: 780,
    mrpDisplay: "₹770–780",
    saveDisplay: "10.4–11.5%",
    image: hamperClassic,
    contentsBullets: [
      "Any 1 cookie jar",
      "Any 1 Food On The Move puff packet",
      "Kunafa or Baklava — 1 box of 4 pieces",
      "1 window jute bag",
    ],
    sections: [makeCookieSection(1), makePuffSection(1), makeSweetSection(), makeJuteBagSection()],
  },
  {
    number: "05",
    slug: "hamper-zindagi-na-milegi-dobara",
    name: "Zindagi Na Milegi Dobara",
    tagline: "5 Items • Cookie + Millet Jar + 2 Puffs + Jute Bag",
    totalItems: 5,
    offerPrice: 800,
    mrpMin: 920,
    mrpMax: 940,
    mrpDisplay: "₹920–940",
    saveDisplay: "13.0–14.9%",
    image: hamperFitness,
    contentsBullets: [
      "Any 1 cookie jar",
      "Any 1 millet jaggery cookie jar",
      "Any 2 Food On The Move puff packets",
      "1 window jute bag",
    ],
    sections: [
      makeCookieSection(1),
      makeMilletSection(),
      makePuffSection(2),
      makeJuteBagSection(),
    ],
  },
  {
    number: "06",
    slug: "hamper-hum-saath-snack-hain",
    name: "Hum Saath Snack Hain",
    tagline: "4 Items • Cookie + Sticks + Sweet Box + Jute Bag",
    totalItems: 4,
    offerPrice: 900,
    mrpMin: 1050,
    mrpMax: 1050,
    mrpDisplay: "₹1,050",
    saveDisplay: "14.3%",
    image: hamperFitness,
    contentsBullets: [
      "Any 1 cookie jar",
      "Any 1 sticks jar",
      "Kunafa or Baklava — 1 box of 4 pieces",
      "1 window jute bag",
    ],
    sections: [makeCookieSection(1), makeSticksSection(), makeSweetSection(), makeJuteBagSection()],
  },
  {
    number: "07",
    slug: "hamper-yeh-jawaani-hai-crunchy",
    name: "Yeh Jawaani Hai Crunchy",
    tagline: "5 Items • Cookie + Millet + Puff + Sweet + Jute Bag",
    totalItems: 5,
    offerPrice: 990,
    mrpMin: 1110,
    mrpMax: 1120,
    mrpDisplay: "₹1,110–1,120",
    saveDisplay: "10.8–11.6%",
    image: hamperFitness,
    contentsBullets: [
      "Any 1 cookie jar",
      "Any 1 millet jaggery cookie jar",
      "Any 1 Food On The Move puff packet",
      "Kunafa or Baklava — 1 box of 4 pieces",
      "1 window jute bag",
    ],
    sections: [
      makeCookieSection(1),
      makeMilletSection(),
      makePuffSection(1),
      makeSweetSection(),
      makeJuteBagSection(),
    ],
  },
  {
    number: "08",
    slug: "hamper-dilwale-treats-le-jayenge",
    name: "Dilwale Treats Le Jayenge",
    tagline: "5 Items • Cookie + Sticks + Millet + Sweet + Jute Bag",
    totalItems: 5,
    offerPrice: 1100,
    mrpMin: 1390,
    mrpMax: 1390,
    mrpDisplay: "₹1,390",
    saveDisplay: "20.9%",
    image: hamperFitness,
    contentsBullets: [
      "Any 1 cookie jar",
      "Any 1 sticks jar",
      "Any 1 millet jaggery cookie jar",
      "Kunafa or Baklava — 1 box of 4 pieces",
      "1 window jute bag",
    ],
    sections: [
      makeCookieSection(1),
      makeSticksSection(),
      makeMilletSection(),
      makeSweetSection(),
      makeJuteBagSection(),
    ],
  },
  {
    number: "09",
    slug: "hamper-kal-ho-naa-ho-treat-toh-ho",
    name: "Kal Ho Naa Ho, Treat Toh Ho",
    tagline: "7 Items • 3 Jars + 2 Puffs + Sweet Box + Jute Bag",
    totalItems: 7,
    offerPrice: 1200,
    mrpMin: 1510,
    mrpMax: 1530,
    mrpDisplay: "₹1,510–1,530",
    saveDisplay: "20.5–21.6%",
    image: hamperParty,
    contentsBullets: [
      "Any 1 cookie jar",
      "Any 1 sticks jar",
      "Any 1 millet jaggery cookie jar",
      "Any 2 Food On The Move puff packets",
      "Kunafa or Baklava — 1 box of 4 pieces",
      "1 window jute bag",
    ],
    sections: [
      makeCookieSection(1),
      makeSticksSection(),
      makeMilletSection(),
      makePuffSection(2),
      makeSweetSection(),
      makeJuteBagSection(),
    ],
  },
  {
    number: "10",
    slug: "hamper-om-shanti-yum",
    name: "Om Shanti Yum",
    tagline: "6 Items • 2 Cookie Jars + Sticks + Millet + Sweet + Bag",
    totalItems: 6,
    offerPrice: 1300,
    mrpMin: 1730,
    mrpMax: 1730,
    mrpDisplay: "₹1,730",
    saveDisplay: "24.9%",
    image: hamperParty,
    contentsBullets: [
      "Any 2 cookie jars",
      "Any 1 sticks jar",
      "Any 1 millet jaggery cookie jar",
      "Kunafa or Baklava — 1 box of 4 pieces",
      "1 window jute bag",
    ],
    sections: [
      makeCookieSection(2),
      makeSticksSection(),
      makeMilletSection(),
      makeSweetSection(),
      makeJuteBagSection(),
    ],
  },
  {
    number: "11",
    slug: "hamper-kabhi-khushi-kabhie-cookies",
    name: "Kabhi Khushi Kabhie Cookies",
    tagline: "7 Items • 2 Cookie Jars + Sticks + Millet + Puff + Sweet + Bag",
    totalItems: 7,
    offerPrice: 1400,
    mrpMin: 1790,
    mrpMax: 1800,
    mrpDisplay: "₹1,790–1,800",
    saveDisplay: "21.8–22.2%",
    image: hamperParty,
    contentsBullets: [
      "Any 2 cookie jars",
      "Any 1 sticks jar",
      "Any 1 millet jaggery cookie jar",
      "Any 1 Food On The Move puff packet",
      "Kunafa or Baklava — 1 box of 4 pieces",
      "1 window jute bag",
    ],
    sections: [
      makeCookieSection(2),
      makeSticksSection(),
      makeMilletSection(),
      makePuffSection(1),
      makeSweetSection(),
      makeJuteBagSection(),
    ],
  },
  {
    number: "12",
    slug: "hamper-blockbuster-badhai-ho",
    name: "Blockbuster Badhai Ho",
    tagline: "10 Items • The Complete Grand Filmi Celebration Hamper",
    totalItems: 10,
    offerPrice: 1500,
    mrpMin: 2000,
    mrpMax: 2000,
    mrpDisplay: "₹2,000",
    saveDisplay: "25.0%",
    image: heroAllProducts,
    contentsBullets: [
      "Any 2 cookie jars",
      "Any 1 sticks jar",
      "Any 1 millet jaggery cookie jar",
      "All 4 Food On The Move puff flavours (1 of each)",
      "Kunafa or Baklava — 1 box of 4 pieces",
      "1 window jute bag",
    ],
    sections: [
      makeCookieSection(2),
      makeSticksSection(),
      makeMilletSection(),
      makePuffSection(4, "all_fixed"),
      makeSweetSection(),
      makeJuteBagSection(),
    ],
  },
];

export type HamperSelections = Record<string, Record<string, number>>;

export function buildDefaultSelections(hamper: GiftingHamper): HamperSelections {
  const out: HamperSelections = {};
  for (const sec of hamper.sections) {
    out[sec.id] = { ...sec.defaultSelections };
  }
  return out;
}

export function getSectionSelectedCount(
  selections: HamperSelections,
  sectionId: string
): number {
  const map = selections[sectionId] || {};
  return Object.values(map).reduce((sum, n) => sum + (n > 0 ? n : 0), 0);
}
