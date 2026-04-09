import React, { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";
import { chatbotCases, ChatCase } from "./chatbotCases";

type Sender = "user" | "bot";

type Message = {
  id: number;
  text: string;
  sender: Sender;
  time: string;
};

type MatchResult = {
  chatCase: ChatCase;
  score: number;
};

function App() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      text: "Olá! Sou seu chatbot. Como posso ajudar hoje?",
      sender: "bot",
      time: getCurrentTime(),
    },
  ]);

  const [lastIntent, setLastIntent] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  function getCurrentTime() {
    return new Date().toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function removeAccents(text: string) {
    return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function normalizeText(text: string) {
    return removeAccents(text)
      .toLowerCase()
      .trim()
      .replace(/[^\w\s]/g, " ")
      .replace(/\s+/g, " ");
  }

  function tokenize(text: string) {
    return normalizeText(text).split(" ").filter(Boolean);
  }

  const fallbackResponses = useMemo(
    () => [
      "Não entendi muito bem. Poderia reformular?",
      "Ainda não consegui entender sua mensagem. Pode escrever de outro jeito?",
      "Não reconheci bem o que você quis dizer. Pode tentar novamente?",
    ],
    [],
  );

  function getRandomItem(items: string[]) {
    return items[Math.floor(Math.random() * items.length)];
  }

  function calculateCaseScore(userMessage: string, chatCase: ChatCase): number {
    const normalizedMessage = normalizeText(userMessage);
    const userTokens = tokenize(userMessage);

    let score = 0;

    for (const keyword of chatCase.keywords) {
      const normalizedKeyword = normalizeText(keyword);
      const keywordTokens = normalizedKeyword.split(" ").filter(Boolean);

      if (normalizedMessage.includes(normalizedKeyword)) {
        score += normalizedKeyword.length >= 10 ? 12 : 8;
      }

      const allTokensMatch = keywordTokens.every((token) =>
        userTokens.includes(token),
      );
      if (allTokensMatch) {
        score += keywordTokens.length * 4;
      }

      for (const token of keywordTokens) {
        if (userTokens.includes(token)) {
          score += 2;
        }
      }
    }

    if (chatCase.requiredKeywords?.length) {
      const normalizedRequired = chatCase.requiredKeywords.map((item) =>
        normalizeText(item),
      );
      const requiredMatched = normalizedRequired.every((item) =>
        normalizedMessage.includes(item),
      );

      if (!requiredMatched) {
        return 0;
      }

      score += 10;
    }

    if (lastIntent && chatCase.intent === lastIntent) {
      score += 3;
    }

    score += chatCase.priority ?? 0;

    return score;
  }

  function findBestCase(userMessage: string): MatchResult | null {
    let bestMatch: MatchResult | null = null;

    for (const chatCase of chatbotCases) {
      const score = calculateCaseScore(userMessage, chatCase);

      if (score > 0 && (!bestMatch || score > bestMatch.score)) {
        bestMatch = { chatCase, score };
      }
    }

    return bestMatch;
  }

  function getBotResponse(userMessage: string) {
    const bestCase = findBestCase(userMessage);

    if (!bestCase) {
      return {
        response: getRandomItem(fallbackResponses),
        intent: null,
      };
    }

    return {
      response: getRandomItem(bestCase.chatCase.responses),
      intent: bestCase.chatCase.intent,
    };
  }

  function sendMessage() {
    const trimmedInput = input.trim();

    if (!trimmedInput) return;

    const userMessage: Message = {
      id: Date.now(),
      text: trimmedInput,
      sender: "user",
      time: getCurrentTime(),
    };

    const botResult = getBotResponse(trimmedInput);

    const botMessage: Message = {
      id: Date.now() + 1,
      text: botResult.response,
      sender: "bot",
      time: getCurrentTime(),
    };

    setMessages((prev) => [...prev, userMessage, botMessage]);
    setLastIntent(botResult.intent);
    setInput("");
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      sendMessage();
    }
  }

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="app">
      <div className="chat-container">
        <div className="chat-header">
          <div>
            <h1>Chatbot Inteligente</h1>
            <p>
              Assistente virtual com intenções, pontuação e respostas variadas
            </p>
          </div>
          <span className="status">Online</span>
        </div>

        <div className="chat-box">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`message-row ${
                message.sender === "user"
                  ? "message-row-user"
                  : "message-row-bot"
              }`}
            >
              <div
                className={`message-bubble ${
                  message.sender === "user" ? "user-message" : "bot-message"
                }`}
              >
                <p>{message.text}</p>
                <span className="message-time">{message.time}</span>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <div className="input-area">
          <input
            type="text"
            placeholder="Digite sua mensagem..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button onClick={sendMessage}>Enviar</button>
        </div>
      </div>
    </div>
  );
}

export default App;
