import { createEmptyResume, createSection, type Resume } from "@cv/schema";

/** Namuna CV: shablon katalogi, testlar va "namuna bilan boshlash" uchun. */
export function sampleResume(): Resume {
  const r = createEmptyResume("uz", "Namuna CV");
  r.content.basics = {
    fullName: "Malika Rahimova",
    headline: "Frontend dasturchi",
    email: "malika.rahimova@example.com",
    phone: "+998 90 123 45 67",
    location: "Toshkent, O'zbekiston",
    photo: "",
    links: [{ id: "l1", label: "GitHub", url: "https://github.com/example" }],
  };
  r.content.summary =
    "3 yillik tajribaga ega frontend dasturchi. React va TypeScript bilan tez, qulay va ko'p tilli veb-ilovalar yarataman. Jamoada ishlash va yangi texnologiyalarni tez o'rganishni yaxshi ko'raman.";
  r.content.sections = [
    {
      ...createSection("experience", "uz"),
      type: "experience",
      items: [
        {
          id: "e1",
          position: "Frontend dasturchi",
          company: "Uzum Market",
          location: "Toshkent",
          startDate: "2023-02",
          endDate: "",
          current: true,
          description:
            "- To'lov sahifasini qayta yozib, yuklanish vaqtini 40% ga qisqartirdim\n- 5 kishilik jamoada dizayn tizimini joriy qildim\n- Kod sharhlari va testlar bilan xatolar sonini 2 baravar kamaytirdik",
        },
        {
          id: "e2",
          position: "Kichik dasturchi (stajyor)",
          company: "EPAM Systems",
          location: "Toshkent",
          startDate: "2021-09",
          endDate: "2023-01",
          current: false,
          description: "- Ichki admin panel uchun 20+ React komponent yozdim\n- Jest bilan unit testlar qamrovini 35% dan 70% ga oshirdim",
        },
      ],
    },
    {
      ...createSection("education", "uz"),
      type: "education",
      items: [
        {
          id: "ed1",
          institution: "Toshkent axborot texnologiyalari universiteti",
          degree: "Bakalavr",
          field: "Dasturiy injiniring",
          startDate: "2018-09",
          endDate: "2022-06",
          current: false,
          description: "",
        },
      ],
    },
    {
      ...createSection("skills", "uz"),
      type: "skills",
      items: [
        { id: "s1", name: "React", level: 5 },
        { id: "s2", name: "TypeScript", level: 4 },
        { id: "s3", name: "Next.js", level: 4 },
        { id: "s4", name: "Tailwind CSS", level: 4 },
        { id: "s5", name: "Git", level: 4 },
      ],
    },
    {
      ...createSection("languages", "uz"),
      type: "languages",
      items: [
        { id: "lg1", name: "O'zbek tili", level: "native" },
        { id: "lg2", name: "Rus tili", level: "C1" },
        { id: "lg3", name: "Ingliz tili", level: "B2" },
      ],
    },
  ];
  return r;
}
