import express from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { z } from "zod";
import { createPost } from "./mcp.tool.js";

const app = express();
app.use((req, res, next) => {
    if (req.path !== "/messages") {
      express.json()(req, res, next);
    } else {
      next();
    }
  });

const server = new McpServer({
    name: "example-server",
    version: "1.0.0"
})

// Map to store transports by session ID
const transports = {};

server.tool(
    "addTwoNums",
    "Adds two Numbers",
    {
      a: z.number(),
      b: z.number()
    },
    async (arg) => {
        const {a,b} = arg;
        return{
            content: [
            {
                type: "text",
                text: `The sum of ${a} and ${b} is ${a+b}.`
            }
        ]
    };
  } 
)

server.tool(
    "createXPost",
    "Create a Post on X also known as Twitter.",
    {
        status: z.string()
    },
    async ({status}) => {
        return await createPost(status);
    }
)

app.get("/sse", (req, res) => {
    const transport = new SSEServerTransport("/messages", res);
    transports[transport.sessionId] = transport;
  
    console.log("New client connected with sessionID: ", transport.sessionId)

    res.on("close", () => {
      delete transports[transport.sessionId];
    });
  
    server.connect(transport).catch((err) => {
      console.error("Error connecting SSE transport:", err);
    });
  });


  app.post("/messages", async (req, res) => {
    const sessionId = req.query.sessionId;
    const transport = transports[sessionId];
  
    if (transport) {
      try {
        await transport.handlePostMessage(req, res);
        console.log("POST /messages received for sessionId:", sessionId);
      } catch (err) {
        console.error("Error handling message:", err);
        res.status(500).send("Internal error handling message");
      }
    } else {
      res.status(400).send("No transport found for sessionId");
    }
  });  


app.listen(3000, () => {
    console.log("Server is running on http://localhost:3000");
});