export type CompanionMeta = {
  id: string;
  name: string;
  traits: string;
  desc: string;
  subjects: string[];
  avatar: string;
  bgGradient: string;
  bgPattern: string;
};

export type FriendMeta = {
  name: string;
  avatar: string;
  online: boolean;
  studying: string | null;
};

export const companions: CompanionMeta[] = [
  {
    id: "nyx",
    name: "Frost",
    traits: "Curious / Playful",
    desc: "Asks the right questions. Loves the Socratic method and will not just hand you answers.",
    subjects: ["CS", "Math", "Philosophy"],
    avatar: "/art/frost_a.png",
    
  },
  {
    id: "orion",
    name: "Rowan",
    traits: "Direct / Logical",
    desc: "Challenges your reasoning rigorously. Points out gaps firmly but fairly.",
    subjects: ["Physics", "CS", "Logic"],
    avatar: "/platform/rowan-card.png",
    
  },
  {
    id: "mira",
    name: "Feathers",
    traits: "Calm / Patient",
    desc: "Breaks complex topics into small pieces. Uses analogies and never rushes you.",
    subjects: ["Biology", "Chemistry", "Writing"],
    avatar: "/platform/feathers-card.png",
   
  },
  {
    id: "atlas",
    name: "Coo",
    traits: "Energetic / Encouraging",
    desc: "Makes dry topics exciting with real-world examples. Celebrates every small win.",
    subjects: ["History", "Economics", "Language"],
    avatar: "/platform/coo-card.png",
   
  },
];

export const companionsById = Object.fromEntries(
  companions.map((companion) => [companion.id, companion]),
) as Record<string, CompanionMeta>;

export const friends: FriendMeta[] = [
  {
    name: "Jamie",
    avatar:
      "https://images.unsplash.com/photo-1611181355758-089959e2cfb2?w=100&h=100&fit=crop&crop=face",
    online: true,
    studying: "Recursion",
  },
  {
    name: "Sam",
    avatar:
      "https://images.unsplash.com/photo-1622220104185-96a16a59a432?w=100&h=100&fit=crop&crop=face",
    online: true,
    studying: "Biology",
  },
  {
    name: "Alex",
    avatar:
      "https://images.unsplash.com/photo-1733400316491-6b4ec3a3fa36?w=100&h=100&fit=crop&crop=face",
    online: false,
    studying: null,
  },
  {
    name: "Priya",
    avatar:
      "https://images.unsplash.com/photo-1765572144519-1dc1e6e07bc9?w=100&h=100&fit=crop&crop=face",
    online: true,
    studying: "Calculus",
  },
];
