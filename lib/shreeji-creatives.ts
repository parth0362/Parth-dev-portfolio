export const posterCategories = [
  "Complete Home Furniture",
  "Bedroom and Storage",
  "Wardrobes",
  "Mandir Designs",
  "Real Project Showcases",
  "Brand Awareness and Lead Generation",
] as const;

export type CreativeImage = {
  src: string;
  width: number;
  height: number;
  alt: string;
  title: string;
  category: string;
  provenance: string;
  objective: string;
};

function poster(
  filename: string,
  title: string,
  category: (typeof posterCategories)[number],
  alt: string,
  objective: string,
  source?: { completedWork?: boolean; width: number; height: number },
): CreativeImage {
  return {
    src: `/images/projects/shreeji/marketing/${filename}.webp`,
    title,
    category,
    alt,
    objective,
    provenance: source?.completedWork
      ? "Completed work photography in the supplied poster"
      : "Illustrative advertising visuals",
    width: source?.width ?? 1122,
    height: source?.height ?? 1402,
  };
}

export const shreejiPosters = [
  poster(
    "premium-interiors-whole-home",
    "Premium interiors for Ahmedabad homes",
    "Complete Home Furniture",
    "Gujarati and English advertisement with a warm living and dining room, a row of furniture services, and a WhatsApp consultation call to action.",
    "Introduce whole-home interior services and invite prospective customers to ask for a consultation.",
  ),
  poster(
    "spaces-made-personal-completed-work",
    "Spaces Made Personal",
    "Real Project Showcases",
    "Completed-work poster with photographs of a fitted bed, a lit mandir, a built-in desk and a media wall.",
    "Show examples across bedrooms, custom furniture and interiors.",
    { completedWork: true, width: 1080, height: 1350 },
  ),
  poster(
    "illuminated-wardrobe-and-dressing",
    "Wardrobes and dressing spaces",
    "Wardrobes",
    "Gujarati advertisement showing an illuminated wardrobe and fitted dressing area with dark bronze typography.",
    "Promote tailored storage, dressing layouts and wardrobe finishes.",
  ),
  poster(
    "bedroom-storage-gujarati",
    "Bedroom furniture with built-in storage",
    "Bedroom and Storage",
    "Gujarati poster with a plum headboard, a full-height wardrobe and a lift-up bed shown in an inset.",
    "Reach homeowners looking for custom bedroom furniture and efficient storage.",
  ),
  poster(
    "whole-home-furniture-multiroom",
    "Furniture for the whole home",
    "Complete Home Furniture",
    "Gujarati advertisement with kitchen, bedroom and TV unit views framed together.",
    "Show how separate room requirements can be combined into a whole-home furniture inquiry.",
  ),
  poster(
    "new-home-furniture-whatsapp",
    "Furnishing a new home",
    "Brand Awareness and Lead Generation",
    "Gujarati poster addressing new homeowners, with an open-plan interior and a prominent green WhatsApp call to action.",
    "Encourage homeowners planning a new home to begin a conversation on WhatsApp.",
  ),
  poster(
    "real-projects-real-craftsmanship",
    "Real Projects. Real Craftsmanship.",
    "Real Project Showcases",
    "Bilingual poster presenting completed media wall, kitchen and mandir photographs in three tall panels.",
    "Build trust with a selection of finished interiors and custom furniture.",
    { completedWork: true, width: 1080, height: 1350 },
  ),
  poster(
    "living-room-fitout-completed-work",
    "Living room fit-out",
    "Real Project Showcases",
    "Completed-work poster with photographs of a dark TV wall, recessed lighting and blue living-room seating.",
    "Show a finished living space and the details of its custom fit-out.",
    { completedWork: true, width: 1080, height: 1350 },
  ),
  poster(
    "illuminated-pooja-unit",
    "Illuminated pooja unit",
    "Mandir Designs",
    "Gujarati advertisement for a lit wooden pooja unit with drawers and a patterned backdrop.",
    "Introduce custom mandir designs that combine a dedicated prayer space with storage.",
  ),
  poster(
    "ahmedabad-furniture-brand-awareness",
    "Made for Ahmedabad homes",
    "Brand Awareness and Lead Generation",
    "Gujarati brand poster showing a living room and smaller examples for custom furniture, storage and interiors.",
    "Make the local service area and the range of furniture work clear at a glance.",
  ),
  poster(
    "kids-bedroom-study-and-storage",
    "Children’s bedroom and study",
    "Bedroom and Storage",
    "Gujarati advertisement showing a children’s bedroom with a study desk, built-in shelves and storage.",
    "Show how sleeping, studying and storage can fit into one room.",
  ),
  poster(
    "compact-bedroom-hydraulic-storage",
    "Smart storage for a compact bedroom",
    "Bedroom and Storage",
    "Gujarati poster annotating a hydraulic storage bed, concealed storage, compact study desk and wardrobe.",
    "Explain space-saving options through a labeled room layout.",
  ),
  poster(
    "carved-mandir-and-storage",
    "Carved mandir with concealed storage",
    "Mandir Designs",
    "Gujarati advertisement showing a carved wooden mandir with an illuminated arch and integrated drawers.",
    "Present custom mandir detailing and storage in a single design.",
  ),
];
