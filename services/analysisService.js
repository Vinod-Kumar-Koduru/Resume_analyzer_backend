// services/analysisService.js
const pdfParse = require("pdf-parse");
require("dotenv").config();

const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);

async function analyzeWithGemini(resumeText) {
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        const result = await model.generateContent({
            contents: [
                {
                    role: "user",
                    parts: [
                        {
                            text: `
You are an expert technical recruiter. Analyze the following resume text and return ONLY a valid JSON object in this format:

{
  "name": "string",
  "email": "string",
  "phone": "string",
  "linkedin_url": "string",
  "portfolio_url": "string",
  "summary": "string",
  "work_experience": [{ "role": "string", "company": "string", "duration": "string", "description": ["string"] }],
  "education": [{ "degree": "string", "institution": "string", "graduation_year": "string" }],
  "technical_skills": ["string"],
  "soft_skills": ["string"],
  "projects": ["string"],
  "certifications": ["string"],
  "resume_rating": "number",
  "improvement_areas": "string",
  "upskill_suggestions": ["string"]
}

Resume Text:
${resumeText}
`
                        }
                    ]
                }
            ]
        });

        let responseText = result.response.text();

        // Clean JSON if wrapped in ```json ... ```
        responseText = responseText.replace(/```json|```/g, "").trim();

        return JSON.parse(responseText);
    } catch (err) {
        console.error("Gemini analysis failed:", err);
        return null; 
    }
}


async function extractTextFromPDF(fileBuffer) {
    try {
        const data = await pdfParse(fileBuffer);
        return data.text || "";
    } catch (err) {
        console.error("PDF extraction failed, fallback:", err);
        return "";
    }
}

function simpleExtract(text) {
    const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-z]{2,}/);
    const phoneMatch = text.match(/(\+?\d{1,3}[-.\s]?)?\d{10}/);
    const linkedinMatch = text.match(/https?:\/\/(www\.)?linkedin\.com\/[a-zA-Z0-9-_/]+/);

    return {
        name: "N/A",
        email: emailMatch ? emailMatch[0] : "N/A",
        phone: phoneMatch ? phoneMatch[0] : "N/A",
        linkedin_url: linkedinMatch ? linkedinMatch[0] : "N/A",
        portfolio_url: "N/A",
        summary: "Basic fallback extraction only",
        work_experience: [],
        education: [],
        technical_skills: [],
        soft_skills: [],
        projects: [],
        certifications: [],
        resume_rating: null,
        improvement_areas: "Upgrade AI parsing for better results",
        upskill_suggestions: []
    };
}

async function analyzeResume(resumeText) {
    if (genAI && process.env.GOOGLE_API_KEY) {
        try {
            const geminiResult = await analyzeWithGemini(resumeText);
            if (geminiResult) return geminiResult;
        } catch (e) {
            console.warn("Gemini failed, using fallback extractor.");
        }
    }
    return simpleExtract(resumeText);
}

module.exports = { extractTextFromPDF, analyzeResume };
