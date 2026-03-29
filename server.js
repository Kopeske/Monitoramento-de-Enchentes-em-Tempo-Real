const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// 1. Rota HTTP Tradicional
app.get('/historico', (req, res) => {
  res.json({
    status: "OK",
    dados: [
      { hora: "10:00", nivel: 1.2 },
      { hora: "10:01", nivel: 1.3 },
      { hora: "10:02", nivel: 1.4 },
    ]
  });
});

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// 2. Conexão WebSocket com lógica de Alerta
wss.on('connection', (ws) => {
  console.log("Monitor de enchente conectado. Aguardando estados críticos...");

  const intervalo = setInterval(() => {
    // Gerando o nível (0 a 5 metros)
    const nivelSimulado = parseFloat((Math.random() * 5).toFixed(2));

    // LÓGICA DE ALERTA: Só envia se o nível for > 4.0
    if (nivelSimulado > 4.0) {
      console.log(`ALERTA: Nível crítico detectado: ${nivelSimulado}m`);
      
      ws.send(JSON.stringify({
        tipo: "ALERTA_ENCHENTE", // Alterado para identificar o evento
        valor: nivelSimulado,
        mensagem: "Risco de transbordamento!",
        timestamp: new Date().toLocaleTimeString('pt-BR')
      }));
    } else {
      // Opcional: Log no console do servidor apenas para debug
      console.log(`Nível seguro: ${nivelSimulado}m (Silencioso no WebSocket)`);
    }
  }, 3000);

  ws.on('close', () => {
    console.log("Cliente desconectado.");
    clearInterval(intervalo);
  });
});

// 3. Rota de Telemetria Leve (Comparação JSON vs Posicional)
app.post('/telemetria-leve', (req, res) => {
  // Dados brutos
  const valor = 4.5;
  const data = "2026-03-23";
  const status = 1; // 1 para OK

  // Formato 1: JSON Tradicional
  const dadosJSON = JSON.stringify({ v: valor, t: data, s: "OK" });

  // Formato 2: Binário Simulado (String Posicional/Delimitada)
  // Removemos os hífens da data para encurtar ainda mais
  const dataCompacta = data.replace(/-/g, ''); 
  const dadosPosicionais = `${valor}|${dataCompacta}|${status}`;

  // Cálculo de economia
  const tamanhoJSON = dadosJSON.length;
  const tamanhoPosicional = dadosPosicionais.length;
  const economia = (((tamanhoJSON - tamanhoPosicional) / tamanhoJSON) * 100).toFixed(1);

  console.log("--- Comparação de Payload ---");
  console.log(`JSON: "${dadosJSON}" (${tamanhoJSON} bytes)`);
  console.log(`Posicional: "${dadosPosicionais}" (${tamanhoPosicional} bytes)`);
  console.log(`Economia de: ${economia}%`);

  res.json({
    original_json: { conteudo: dadosJSON, bytes: tamanhoJSON },
    compacto_posicional: { conteudo: dadosPosicionais, bytes: tamanhoPosicional },
    analise: `O formato posicional é ${economia}% menor.`
  });
});
server.listen(3000, () => {
  console.log("Servidor de Monitoramento em http://localhost:3000");
});

// O que mudou e por quê?
// Conversão para Float: Usei parseFloat() no nivelSimulado. Como o .toFixed(2) retorna uma String, precisamos converter para número para que a comparação lógica > 4.0 funcione corretamente.

// Condicional de Disparo (if): A função ws.send() foi movida para dentro do bloco condicional. Agora, se o nível for 3.5, o servidor processa a informação internamente, mas o cliente (Frontend) não recebe nada, economizando processamento.

// Identificação do Tipo: Mudei o campo tipo para "ALERTA_ENCHENTE". Isso ajuda o seu Front-end a diferenciar uma leitura comum de um aviso de emergência (podendo tocar um som ou mudar a cor da tela para vermelho).