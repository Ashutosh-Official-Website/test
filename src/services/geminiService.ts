/// <reference types="vite/client" />
import { GoogleGenerativeAI } from "@google/generative-ai";
import { LevelData } from "../types";

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY || "";
const genAI = new GoogleGenerativeAI(API_KEY);

const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

export const generateLevel = async (prompt: string): Promise<LevelData | null> => {
    try {
        const fullPrompt = `
      You are a level architect for a physics-based slingshot game (like Angry Birds).
      Create a level based on this description: "${prompt}".
      
      Output strictly a JSON object with this shape:
      {
        "name": "Level Name",
        "blocks": [
          { "type": "wood"|"stone"|"glass", "x": number, "y": number, "width": number, "height": number }
        ],
        "enemies": [
          { "x": number, "y": number, "radius": number }
        ]
      }
      
      Coordinates system: x=0 is left, x=800 is right. y=0 is top, y=600 is bottom. Ground is at y=580.
      Place blocks stacked on the ground or on each other. Do not place them floating unless specified.
      Enemies should be on valid surfaces.
    `;

        const result = await model.generateContent(fullPrompt);
        const response = await result.response;
        const text = (response as any).text();

        // Simple parsing, assuming valid JSON returned
        // In production, use standard json cleaning
        const jsonStr = text.replace(/```json|```/g, "").trim();
        const data = JSON.parse(jsonStr) as LevelData;

        return data;
    } catch (error) {
        console.error("Gemini Level Generation Error:", error);
        return null;
    }
};

export const getStrategyHint = async (worldState: string): Promise<string> => {
    // Implementation for hints using worldState
    console.log("Analyzing:", worldState);
    return "Aim for the base structure to topple it!";
};
