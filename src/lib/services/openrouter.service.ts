import { z } from "zod";

export interface OpenRouterMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface OpenRouterRequest {
  model: string;
  messages: OpenRouterMessage[];
  temperature?: number;
  max_tokens?: number;
  response_format?: {
    type: "json_schema";
    json_schema: {
      name: string;
      strict: boolean;
      schema: Record<string, unknown>;
    };
  };
}

export interface OpenRouterResponse {
  id: string;
  model: string;
  choices: {
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }[];
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface OpenRouterError {
  error: {
    message: string;
    code: string;
  };
}

export class OpenRouterService {
  private readonly apiKey: string;
  private readonly baseUrl = "https://openrouter.ai/api/v1";

  constructor(apiKey: string) {
    if (!apiKey) {
      throw new Error("OpenRouter API key is required");
    }
    this.apiKey = apiKey;
  }

  async chat(request: OpenRouterRequest): Promise<OpenRouterResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://10xcards.app",
          "X-Title": "10xCards",
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        const errorData = (await response.json()) as OpenRouterError;
        throw new Error(`OpenRouter API error: ${errorData.error.message} (${errorData.error.code})`);
      }

      return (await response.json()) as OpenRouterResponse;
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Failed to call OpenRouter API: ${error.message}`);
      }
      throw new Error("Failed to call OpenRouter API: Unknown error");
    }
  }

  async chatWithSchema<T>(
    request: Omit<OpenRouterRequest, "response_format">,
    zodSchema: z.ZodSchema<T>,
    schemaName: string
  ): Promise<T> {
    const jsonSchema = this.zodToJsonSchema(zodSchema);

    const fullRequest: OpenRouterRequest = {
      ...request,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: schemaName,
          strict: true,
          schema: jsonSchema,
        },
      },
    };

    const response = await this.chat(fullRequest);

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No content in OpenRouter response");
    }

    try {
      const parsed = JSON.parse(content);
      return zodSchema.parse(parsed);
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Failed to parse or validate response: ${error.message}`);
      }
      throw new Error("Failed to parse or validate response");
    }
  }

  private zodToJsonSchema(schema: z.ZodSchema): Record<string, unknown> {
    const shape = (schema as z.ZodObject<z.ZodRawShape>)._def.shape();
    const properties: Record<string, unknown> = {};
    const required: string[] = [];

    for (const [key, value] of Object.entries(shape)) {
      const zodType = value as z.ZodTypeAny;

      if (zodType instanceof z.ZodString) {
        properties[key] = { type: "string" };
      } else if (zodType instanceof z.ZodNumber) {
        properties[key] = { type: "number" };
      } else if (zodType instanceof z.ZodBoolean) {
        properties[key] = { type: "boolean" };
      } else if (zodType instanceof z.ZodArray) {
        const itemType = zodType._def.type;
        if (itemType instanceof z.ZodObject) {
          properties[key] = {
            type: "array",
            items: this.zodToJsonSchema(itemType),
          };
        } else {
          properties[key] = {
            type: "array",
            items: { type: "string" },
          };
        }
      } else if (zodType instanceof z.ZodObject) {
        properties[key] = this.zodToJsonSchema(zodType);
      }

      if (!zodType.isOptional()) {
        required.push(key);
      }
    }

    return {
      type: "object",
      properties,
      required,
      additionalProperties: false,
    };
  }
}
