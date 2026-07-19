export interface HotspotKeyframe {
  /** numéro d'image DANS LA SÉQUENCE (même numérotation que vos fichiers, ex: 40 pour img_040.jpg) */
  frame: number;
  /** position en % depuis la gauche (0-100) à cette image précise */
  x: number;
  /** position en % depuis le haut (0-100) à cette image précise */
  y: number;
}

export interface HotspotConfig {
  id: string;
  /**
   * Trajectoire du hotspot : au moins 2 points de passage (image, x%, y%).
   * - Le hotspot apparaît en fondu à l'approche de la 1ère image, suit une position
   *   interpolée linéairement entre les points au fil du scroll, puis disparaît en
   *   fondu après la dernière image — donnant l'impression d'être "collé" à l'objet
   *   qui bouge dans la séquence.
   * - 2 points = trajectoire en ligne droite. Ajoutez des points intermédiaires pour
   *   une trajectoire courbe qui suit précisément l'objet à l'écran.
   */
  keyframes: [HotspotKeyframe, ...HotspotKeyframe[]];
  title: string;
  description: string;
}

export interface SequenceConfig {
  /** dossier sous /public, ex: "/sequence-1" */
  folder: string;
  frameCount: number;
  /** index du premier fichier (1 pour img_001.jpg) */
  startIndex?: number;
  filePrefix?: string;
  fileExtension?: string;
  padLength?: number;
  /** poids de la séquence dans le scroll total, en unités de vh (défaut 300) */
  vh?: number;
  label?: string;
  hotspots?: HotspotConfig[];
}
