export const business = {
  name: "Spigelmyer Plumbing & Heating Inc.",
  phone: "(215) 932-9330",
  phoneHref: "tel:+12159329330",
  email: "spigelmyer@gmail.com",
  serviceArea:
    "Serving Montgomery County and parts of Philadelphia, Chester, and Bucks counties.",
};

export const navLinks = [
  { label: "Home", href: "/" },
  { label: "About", href: "/#about" },
  { label: "Gallery", href: "/gallery" },
  { label: "Service Area", href: "/#service-area" },
  { label: "Contact", href: "/#contact" },
];

export const about = {
  title: "About Us",
  paragraphs: [
    "My name is Brian Spigelmyer, and I founded Spigelmyer Plumbing & Heating Inc. in 2006. My father, Bill Spigelmyer, started our family’s plumbing business in 1981. I started working alongside my father when I was young. He taught me most of the skills I use today. In 2007, I earned my master plumber’s license.",
    "Before joining the business full time, I graduated from the University of Pittsburgh with a business degree. I worked in the corporate world for a year and quickly realized that carrying on the family business would be much more rewarding.",
    "Spigelmyer Plumbing & Heating Inc. takes great pride in the work we do. We hold ourselves to the same standards in your home as we do in our own. Our goal is to give you lasting value through quality work and dependable service.",
  ],
  highlights: [
    { label: "Family business since", value: "1981" },
    { label: "Company founded", value: "2006" },
    { label: "Master Plumber since", value: "2007" },
  ],
};


export const partners = [
  { name: "Crown Boiler", image: "/images/partners/crown.png" },
  { name: "Grohe", image: "/images/partners/grohe.png" },
  { name: "Navien", image: "/images/partners/navien.png" },
  { name: "Rinnai", image: "/images/partners/rinnai.png" },
  { name: "Water Commander", image: "/images/partners/water-commander.png" },
];

export const partnerLogos = partners.map((partner) => ({
  src: partner.image,
  alt: partner.name,
}));


export const galleryCategories = [
  {
    id: "bathrooms",
    title: "Bathrooms",
    description: "Full bathroom remodels, tile, fixtures, and custom shower installations.",
  },
  {
    id: "heating",
    title: "Heating",
    description: "Boilers, radiant floors, and water heaters.",
  },
  {
    id: "other",
    title: "Other",
    description: "Additional plumbing and heating work from recent jobs.",
  },
];
