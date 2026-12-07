import type { Question } from './questions'
import { DEFAULT_STEPS, type Step, type Steps, WORK_STAGES, type WorkStage } from './steps'

/* Starting points for different kinds of work: commission types, questions for the request form, names
   for the stages and a heading for the home page. Picked during setup, or later in Settings. */

type Starter = Omit<Question, 'id' | 'hint' | 'types' | 'prices' | 'image'> & { hint?: string }

export interface WorkKind {
  key: string
  name: string
  /** One line on the tile. */
  about: string
  tagline: string
  /** The home page heading; {name} is the artist's name. '' keeps the standard one, in each visitor's language. */
  heroTitle: string
  types: { name: string; description: string; price: number }[]
  questions: Starter[]
  steps: Partial<Record<WorkStage, Partial<Step>>>
}

const usage: Starter = {
  label: 'How will you use it?',
  kind: 'choice',
  options: ['Personal', 'Stream or social media', 'Game or video', 'Commercial'],
  required: true,
}

export const WORK_KINDS: WorkKind[] = [
  {
    key: 'illustration',
    name: 'Illustration',
    about: 'Drawings and paintings',
    tagline: 'Custom illustrations, drawn with care.',
    heroTitle: '',
    types: [
      { name: 'Sketch', description: 'A clean, loose sketch of one character.', price: 2500 },
      { name: 'Flat colour', description: 'Lineart with flat colours and simple shading.', price: 5000 },
      { name: 'Full render', description: 'Fully painted illustration with a simple background.', price: 9000 },
    ],
    questions: [{ label: 'Which character is it for?', kind: 'text', options: [], required: false }],
    steps: {},
  },
  {
    key: 'vtuber',
    name: 'VTuber art',
    about: 'Models, emotes and overlays',
    tagline: 'Models, emotes and stream art for VTubers.',
    heroTitle: 'VTuber art by {name}',
    types: [
      { name: 'Emote pack', description: 'Three emotes, in every size Twitch and Discord ask for.', price: 4500 },
      { name: 'Model art', description: 'A full model drawn and split into parts, ready to be rigged.', price: 60000 },
      { name: 'Overlay', description: 'A stream overlay with screens for starting, live and ending.', price: 15000 },
    ],
    questions: [
      {
        label: 'Do you have a reference sheet for your character?',
        kind: 'choice',
        options: ['Yes', 'No'],
        required: true,
      },
      { label: 'Where do you stream?', kind: 'text', options: [], required: false },
    ],
    steps: {
      in_progress: { name: 'Art' },
      finishing: { name: 'Files', about: 'Getting the files ready, split into parts where needed.', icon: 'layers' },
    },
  },
  {
    key: 'voice',
    name: 'Voice acting',
    about: 'Lines, voice packs, narration',
    tagline: 'Voices for your characters, streams and stories.',
    heroTitle: 'Voice work by {name}',
    types: [
      { name: 'Short lines', description: 'Up to five lines, two takes each.', price: 2000 },
      { name: 'Voice pack', description: 'A set of reactions and phrases for a character.', price: 6000 },
      { name: 'Narration', description: 'Reading of a text, per five minutes of finished audio.', price: 5000 },
    ],
    questions: [
      { label: 'Your script', hint: 'Paste it here, or a link to it.', kind: 'long', options: [], required: true },
      usage,
    ],
    steps: {
      sketch: {
        name: 'Script check',
        about: 'Going through your script and asking about anything unclear.',
        icon: 'text',
      },
      in_progress: { name: 'Recording', icon: 'mic' },
      finishing: { name: 'Editing', about: 'Cleaning up and mastering the takes.', icon: 'waveform' },
    },
  },
  {
    key: 'music',
    name: 'Music and sound',
    about: 'Songs, loops, sound effects',
    tagline: 'Music and sound made for you.',
    heroTitle: 'Music by {name}',
    types: [
      { name: 'Loop or jingle', description: 'Up to 30 seconds, seamless if you need it.', price: 4000 },
      { name: 'Song', description: 'A full track of up to three minutes.', price: 20000 },
      { name: 'Sound effects', description: 'A pack of ten effects.', price: 6000 },
    ],
    questions: [{ label: 'Mood or genre', kind: 'text', options: [], required: false }, usage],
    steps: {
      sketch: { name: 'Demo', about: 'A rough first version, to check the direction.', icon: 'music' },
      in_progress: { name: 'Production', icon: 'headphones' },
      finishing: { name: 'Mixing', about: 'Mixing and mastering the final version.', icon: 'waveform' },
    },
  },
  {
    key: 'writing',
    name: 'Writing',
    about: 'Stories, lore, poems',
    tagline: 'Stories and words for your characters and worlds.',
    heroTitle: 'Writing by {name}',
    types: [
      { name: 'Short story', description: 'Up to 2,000 words.', price: 4000 },
      { name: 'Character backstory', description: 'History, personality and a short scene.', price: 3000 },
      { name: 'Poem', description: 'One poem, in a form you choose.', price: 1500 },
    ],
    questions: [{ label: 'Rating', kind: 'choice', options: ['General', 'Teen', 'Mature'], required: true }],
    steps: {
      sketch: { name: 'Outline', icon: 'text' },
      in_progress: { name: 'Writing', icon: 'feather' },
      finishing: { name: 'Editing', icon: 'book' },
    },
  },
  {
    key: 'crafts',
    name: 'Crafts and props',
    about: 'Plushies, props, jewellery',
    tagline: 'Handmade pieces, made to order.',
    heroTitle: 'Handmade by {name}',
    types: [
      { name: 'Small piece', description: 'A keychain, pin or charm.', price: 2500 },
      { name: 'Plushie', description: 'A plushie of your character, about 30 cm tall.', price: 12000 },
      { name: 'Cosplay prop', description: 'A prop made from foam or resin, painted.', price: 15000 },
    ],
    questions: [
      { label: 'Size', kind: 'text', options: [], required: false },
      { label: 'Country it ships to', kind: 'text', options: [], required: true },
    ],
    steps: {
      sketch: { name: 'Design', icon: 'pencil' },
      in_progress: { name: 'Making', icon: 'scissors' },
      finishing: { name: 'Packing', about: 'Being packed and sent.', icon: 'package' },
    },
  },
  {
    key: '3d',
    name: '3D models',
    about: 'Characters, props, rigging',
    tagline: '3D models for games, VR and animation.',
    heroTitle: '3D models by {name}',
    types: [
      { name: 'Prop', description: 'One object, textured.', price: 6000 },
      { name: 'Character model', description: 'A full character, textured and ready to rig.', price: 40000 },
      { name: 'Rigging', description: 'A rig for a model you already have.', price: 15000 },
    ],
    questions: [
      { label: 'File format', kind: 'choice', options: ['FBX', 'OBJ', 'VRM', 'Blender'], required: true },
      {
        label: 'Where will it be used?',
        hint: 'A game engine, VRChat, a render...',
        kind: 'text',
        options: [],
        required: false,
      },
    ],
    steps: {
      sketch: { name: 'Blockout', about: 'The rough shapes and proportions.', icon: 'box' },
      in_progress: { name: 'Modelling', icon: 'shapes' },
      refining: {
        name: 'Retopology',
        about: 'A clean mesh, ready to be textured and moved.',
        icon: 'wrench',
        on: true,
      },
      detailing: { name: 'Textures', icon: 'palette', on: true },
      finishing: {
        name: 'Rigging & export',
        about: 'Rigged where needed, and exported in the formats asked for.',
        icon: 'layers',
      },
    },
  },
]

export const workKind = (key: string): WorkKind | undefined => WORK_KINDS.find((kind) => kind.key === key)

/** A kind's stages in full: what it names, on top of the standard ones. */
export function kindSteps(kind: WorkKind): Steps {
  const steps = { ...DEFAULT_STEPS }
  for (const stage of WORK_STAGES) steps[stage] = { ...DEFAULT_STEPS[stage], ...kind.steps[stage] }

  return steps
}
