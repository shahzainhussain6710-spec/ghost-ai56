
import { GoogleGenAI } from "@google/genai";
import { ArtisticStyle, AspectRatio } from "../types";

const MODEL_NAME = 'gemini-2.5-flash-image';

export const generateImageFromNanoBanana = async (
  prompt: string,
  style: ArtisticStyle,
  aspectRatio: AspectRatio,
  sourceImage?: { data: string; mimeType: string }
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Construct a more explicit instruction set for the model
  const styleInstruction = `Style: ${style}.`;
  const baseInstruction = sourceImage 
    ? `Analyze the provided image and modify it according to this request: ${prompt}. Maintain the core composition but transform the aesthetic into a high-quality ${style} work.`
    : `Create a high-resolution ${style} masterpiece. Subject: ${prompt}. Focus on intricate details, professional lighting, and clean composition.`;

  try {
    const parts: any[] = [];
    
    if (sourceImage) {
      parts.push({
        inlineData: {
          data: sourceImage.data,
          mimeType: sourceImage.mimeType,
        },
      });
    }
    
    parts.push({ text: `${styleInstruction} ${baseInstruction}` });

    // Calling the API with the standard array-wrapped contents
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: [{ parts }],
      config: {
        imageConfig: {
          aspectRatio: aspectRatio,
        },
      },
    });

    const candidate = response.candidates?.[0];
    if (!candidate?.content?.parts) {
      throw new Error("The engine returned an empty manifestation. Try adjusting your prompt.");
    }

    for (const part of candidate.content.parts) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }

    throw new Error("No visual data detected in the response stream.");
  } catch (error: any) {
    console.error("Gemini Image Generation Error:", error);
    // User friendly messaging for technical RPC errors
    if (error.message?.includes('xhr error') || error.message?.includes('500')) {
      throw new Error("Network saturation or payload overflow. Try using a smaller source image or a simpler prompt.");
    }
    throw error;
  }
};
