
export type ArtisticStyle = 
  | 'Photorealistic' 
  | 'Anime' 
  | 'Cinematic' 
  | 'Surreal' 
  | 'Watercolor' 
  | 'Moebius' 
  | 'Hyper-realistic'
  | 'Cyberpunk'
  | 'Oil Painting'
  | 'Steampunk'
  | 'Vaporwave';

export type AspectRatio = '1:1' | '3:4' | '4:3' | '9:16' | '16:9';

export interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  style: ArtisticStyle;
  aspectRatio: AspectRatio;
  timestamp: number;
}
