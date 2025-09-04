import { Injectable } from '@nestjs/common';
import OpenAI from 'openai';

export interface QARequest {
  question: string;
  fileId: string;
}

export interface QAResponse {
  answer: string;
  relevantText: string;
}

@Injectable()
export class OpenAIService {
  private openai: OpenAI;

  constructor() {
    this.openai = new OpenAI({
      apiKey: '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',
    });
  }

  extractRelevantSentences(documentContent: string, userQuestion: string): string {
    if (!documentContent || !userQuestion) {
      return "No relevant information found in the document.";
    }

    const keywords = userQuestion
      .match(/\b\w{3,}\b/g)
      ?.map(w => w.toLowerCase()) || [];


    if (keywords.length === 0) {
      return "No relevant information found in the document.";
    }

    const sentences = documentContent.match(/[^.!?\n]+[.!?]?/g) || [];
    const matches = sentences.filter(sentence => {
      const lowerSentence = sentence.toLowerCase();
      return keywords.some(keyword => lowerSentence.includes(keyword));
    });

    if (matches.length > 0) {
      return matches.map(s => s.trim()).join(' ');
    } else {
      return matches.length > 0
  ? matches.map(s => s.trim()).join(' ')
  : sentences.slice(0, 10).map(s => s.trim()).join(' ');
    }
  }

  async answerQuestion(question: string, documentContent: string): Promise<QAResponse> {
    try {
      const relevantText = this.extractRelevantSentences(documentContent, question);

      const prompt = `You are a helpful document assistant. Given the following document content and a user question, answer ONLY if the answer is present in the document. If not, say: "I couldn't find that information in the provided document."

Document content:
${relevantText}

Question: ${question}

Answer:`;

      let model = process.env.OPENAI_MODEL || "gpt-4o-mini";
      let completion: any;
      try {
        completion = await this.openai.chat.completions.create({
          model,
          messages: [
            {
              role: "system",
              content: "You are a helpful document assistant. Answer questions based only on the provided document content."
            },
            {
              role: "user",
              content: prompt
            }
          ],
          max_tokens: 512,
          temperature: 0.2
        });
      } catch (primaryErr) {
        model = "gpt-3.5-turbo";
        completion = await this.openai.chat.completions.create({
          model,
          messages: [
            {
              role: "system",
              content: "You are a helpful document assistant. Answer questions based only on the provided document content."
            },
            {
              role: "user",
              content: prompt
            }
          ],
          max_tokens: 512,
          temperature: 0.2
        });
      }

      const answer = completion.choices?.[0]?.message?.content?.trim() ||
        "I couldn't process your question. Please try again.";

      return {
        answer,
        relevantText
      };
    } catch (error) {
      console.error('OpenAI API error:', error);
      throw new Error('Failed to process question with OpenAI API');
    }
  }
}
