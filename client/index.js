import dotenv from "dotenv";
import readline from "readline";
import { GoogleGenAI } from "@google/genai";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";

dotenv.config();
let tools = [];

// Gemini API Setup
const API_KEY = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey: API_KEY });

// MCP Client Setup
const mcpClient = new Client({
  name: "example-client",
  version: "1.0.0",
});

// Create a promise-based readline function
function askQuestion(query) {
  return new Promise((resolve) => rl.question(query, resolve));
}

// Initialize readline interface
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const chatHistory = [];

try {
  await mcpClient.connect(new SSEClientTransport(new URL("http://localhost:3000/sse")));
  console.log("Connected to MCP server");

  tools = (await mcpClient.listTools()).tools.map(tool => {
    return {
      name: tool.name,
      description: tool.description,
      parameters: {
        type: tool.inputSchema.type,
        properties: tool.inputSchema.properties,
        required: tool.inputSchema.required
      }
    };
  });
  console.log("Available Tools:", tools);
  chatLoop();
} catch (err) {
  console.error("Failed to connect to MCP server:", err);
}

// Chat Loop
async function chatLoop(toolCall) {
  if (toolCall) {
    console.log("Calling tool:", toolCall.name);

    chatHistory.push({
      role: "model",
      parts: [{ text: `Calling tool ${toolCall.name}`, type: "text" }],
    });

    try {
      const toolResult = await mcpClient.callTool({
        name: toolCall.name,
        arguments: toolCall.args,
      });

      chatHistory.push({
        role: "user",
        parts: [
          {
            text: "Tool result: " + toolResult.content?.[0]?.text ?? "No result",
            type: "text",
          },
        ],
      });
    } catch (error) {
      console.error("Tool call failed:", error);
      return;
    }
  } else {
    const question = await askQuestion('You: ');
    chatHistory.push({
      role: "user",
      parts: [{ text: question, type: "text" }],
    });
  }

  const response = await ai.models.generateContent({
    model: "gemini-2.0-flash", // Or "gemini-pro", update based on your access
    contents: chatHistory,
    config: {
      tools: [{ functionDeclarations: tools }],
    },
  });

  const functionCall = response.candidates[0].content.parts[0].functionCall;
  const responseText = response.candidates[0].content.parts[0].text;
  
  if (functionCall) {
    console.log(`AI: ${functionCall}`)
    return chatLoop(functionCall);
  } else if (responseText) {
    chatHistory.push({
      role: "model",
      parts: [{ text: responseText, type: "text" }],
    });
    console.log(`AI: ${responseText}`);
  } else {
    console.log("AI gave no response.");
  }

  chatLoop();
}

/*async function startChat() {
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });

  const chat = model.startChat({ history: [] });

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: "You: ",
  });

  console.log("🤖 Gemini Chatbot is ready. Type your message below:");

  rl.prompt();

  rl.on("line", async (input) => {
    if (input.toLowerCase() === "exit") {
      console.log("👋 Goodbye!");
      rl.close();
      return;
    }

    try {
      const result = await chat.sendMessage(input);
      const response = result.response.text();
      console.log("Gemini:", response);
    } catch (err) {
      console.error("❌ Error talking to Gemini:", err.message);
    }

    rl.prompt();
  });
}

startChat();*/
