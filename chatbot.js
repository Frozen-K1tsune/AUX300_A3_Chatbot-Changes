const chatBody = document.getElementById("chatBody");
const userInput = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");

// === Session Memory & Account Info ===
const sessionMemory = {
  balance: 70,               // current balance
  usage: { data: 2, mins: 500, messages: 120 }, 
  plan: { base: 50, extraData: 10 },
  invoices: [],
  disputes: [],
  conversationHistory: [],
  lastAction: null
};

// === Add Message ===
function addMessage(text, sender) {
  const msg = document.createElement("div");
  msg.classList.add("message", sender);
  msg.textContent = text;
  chatBody.appendChild(msg);
  chatBody.scrollTop = chatBody.scrollHeight;
}

// === Generative Fallbacks ===
const generativePatterns = [
  "I see! Let me look into that for you...",
  "Got it, I'm checking your account details now.",
  "Interesting, let me handle that and get back to you.",
  "Thanks for letting me know. I’ll find the best solution.",
  "Hmm… I’m on it! Just a moment while I review."
];

// === Action Mapping ===
const actionsMap = {
  "Pay Bill": () => promptPayment(),
  "Export Invoice": () => generateInvoice(),
  "Start Dispute": () => promptDispute(),
  "Check Usage": () => showUsage(),
  "Explain Fees": () => showFees(),
  "View Breakdown": () => showBreakdown()
};

// === Intent Detection ===
function detectIntent(input) {
  const text = input.toLowerCase();
  let topic = "unknown";

  if (/pay|payment|bill/.test(text)) topic = "payment";
  else if (/charge|high|unexpected/.test(text)) topic = "charges";
  else if (/export|invoice|statement/.test(text)) topic = "invoice";
  else if (/usage|data|minutes/.test(text)) topic = "usage";
  else if (/fees|explain|extra/.test(text)) topic = "fees";
  else if (/dispute|problem|issue/.test(text)) topic = "dispute";

  sessionMemory.conversationHistory.push(topic);
  if(sessionMemory.conversationHistory.length>15) sessionMemory.conversationHistory.shift();

  let response = "";
  let actions = [];

  switch(topic) {
    case "payment":
      response = `Your current balance is $${sessionMemory.balance}. Would you like to make a payment?`;
      actions = ["Pay Bill"];
      break;
    case "charges":
      response = "I can review your charges. Would you like a detailed breakdown or start a dispute?";
      actions = ["View Breakdown","Start Dispute"];
      break;
    case "invoice":
      response = "I can generate a new invoice or show past invoices. What do you need?";
      actions = ["Export Invoice"];
      break;
    case "usage":
      response = `You have ${sessionMemory.usage.data} GB data, ${sessionMemory.usage.mins} mins, ${sessionMemory.usage.messages} messages remaining.`;
      actions = ["Check Usage","Explain Fees"];
      break;
    case "fees":
      response = `Your plan: Base $${sessionMemory.plan.base}, Extra data $${sessionMemory.plan.extraData}.`;
      actions = ["Explain Fees","Pay Bill"];
      break;
    case "dispute":
      response = "Please describe the issue and I will submit a dispute.";
      actions = ["Start Dispute"];
      break;
    default:
      response = generativePatterns[Math.floor(Math.random()*generativePatterns.length)];
      actions = ["Pay Bill","Export Invoice","Start Dispute","Check Usage","Explain Fees"];
      break;
  }

  return { msg: response, actions };
}

// === Render Action Buttons ===
function renderActionButtons(actions){
  const wrapper = document.createElement("div");
  wrapper.classList.add("actions");
  actions.forEach(a=>{
    const btn = document.createElement("button");
    btn.classList.add("action-btn","light");
    btn.textContent = a;
    btn.onclick = ()=>{ addMessage(a,"user"); handleAction(a); };
    wrapper.appendChild(btn);
  });
  chatBody.appendChild(wrapper);
}

// === Handle Actions ===
function handleAction(action){
  sessionMemory.lastAction = action;
  if(actionsMap[action]) actionsMap[action]();
  else addMessage(generativePatterns[Math.floor(Math.random()*generativePatterns.length)],"bot");
}

// === Payments ===
function promptPayment() {
  const amount = prompt(`Enter payment amount (balance: $${sessionMemory.balance})`);
  const num = parseFloat(amount);
  if(!num || num <= 0) {
    addMessage("⚠️ Invalid payment amount.", "bot");
    return;
  }
  if(num > sessionMemory.balance) {
    addMessage(`⚠️ Amount exceeds balance. Current balance: $${sessionMemory.balance}`, "bot");
    return;
  }
  sessionMemory.balance -= num;
  sessionMemory.invoices.push({ amount: num, date: new Date().toLocaleDateString() });
  addMessage(`✅ Payment of $${num} processed successfully. Remaining balance: $${sessionMemory.balance}`, "bot");
}

// === Invoice Generation ===
function generateInvoice() {
  if(sessionMemory.invoices.length === 0) {
    addMessage("No invoices yet. You can make a payment first.", "bot");
    return;
  }
  let invText = "Your past invoices:\n";
  sessionMemory.invoices.forEach((i, idx) => invText += `${idx+1}. $${i.amount} - ${i.date}\n`);
  addMessage(invText, "bot");
}

// === Dispute ===
function promptDispute() {
  const issue = prompt("Please describe the dispute (min 5 characters):");
  if(!issue || issue.length < 5) {
    addMessage("⚠️ Issue description too short.", "bot");
    return;
  }
  sessionMemory.disputes.push({ issue, date: new Date().toLocaleString() });
  addMessage("✅ Dispute submitted. Our team will review within 24 hours.", "bot");
}

// === Usage & Fees ===
function showUsage() {
  const u = sessionMemory.usage;
  addMessage(`📊 Usage: ${u.data} GB data, ${u.mins} mins, ${u.messages} messages.`, "bot");
}

function showFees() {
  const p = sessionMemory.plan;
  addMessage(`💰 Plan Fees: Base $${p.base}, Extra Data $${p.extraData}`, "bot");
}

function showBreakdown() {
  addMessage(`📑 Charges breakdown: Base $${sessionMemory.plan.base} + Extra data $${sessionMemory.plan.extraData} + taxes $5`, "bot");
}

// === Send Message ===
function handleSend(){
  const text = userInput.value.trim();
  if(!text) return;
  addMessage(text,"user");
  userInput.value="";
  setTimeout(()=>{
    const result = detectIntent(text);
    addMessage(result.msg,"bot");
    if(result.actions) renderActionButtons(result.actions);
  }, 300);
}

sendBtn.onclick = handleSend;
userInput.addEventListener("keypress", e => { if(e.key === "Enter") handleSend(); });