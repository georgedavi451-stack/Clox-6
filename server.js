const http=require("http"),fs=require("fs"),path=require("path");
const {WebSocketServer}=require("ws");const {URL}=require("url");
const PORT=Number(process.env.PORT||3000),HOST=process.env.HOST||"0.0.0.0";
const MAX_ROOMS=Number(process.env.MAX_ROOMS||100),MAX_PLAYERS=Number(process.env.MAX_PLAYERS_PER_ROOM||12);
const rooms=new Map(),clients=new Map();
function json(res,status,data){const b=JSON.stringify(data);res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","Access-Control-Allow-Origin":process.env.CORS_ORIGIN||"*","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type"});res.end(b)}
function body(req){return new Promise((ok,no)=>{let s="";req.on("data",c=>{s+=c;if(s.length>16000){no(Error("Corpo muito grande"));req.destroy()}});req.on("end",()=>{try{ok(s?JSON.parse(s):{})}catch{no(Error("JSON inválido"))}});req.on("error",no)})}
function pub(r){return{id:r.id,title:r.title,gameId:r.gameId,players:r.players.size,capacity:r.capacity,createdAt:r.createdAt}}
function id(){return Math.random().toString(36).slice(2,8).toUpperCase()}
function broadcast(r,m,except){const s=JSON.stringify(m);for(const [ws,c] of clients)if(c.room===r.id&&ws!==except&&ws.readyState===1)ws.send(s)}
const server=http.createServer(async(req,res)=>{
 if(req.method==="OPTIONS"){res.writeHead(204,{"Access-Control-Allow-Origin":"*"});return res.end()}
 const u=new URL(req.url,"http://"+(req.headers.host||"localhost"));
 if(req.method==="GET"&&(u.pathname==="/"||u.pathname==="/test")){try{res.writeHead(200,{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"});return res.end(fs.readFileSync(path.join(__dirname,"public","test.html")))}catch{return json(res,500,{error:"Página de teste ausente"})}}
 if(req.method==="GET"&&u.pathname==="/health")return json(res,200,{status:"ok",version:"0.2.0",uptimeSeconds:Math.floor(process.uptime()),rooms:rooms.size,connectedPlayers:clients.size});
 if(req.method==="GET"&&u.pathname==="/api/rooms")return json(res,200,{rooms:[...rooms.values()].map(pub)});
 if(req.method==="POST"&&u.pathname==="/api/rooms"){let b;try{b=await body(req)}catch(e){return json(res,400,{error:e.message})}
  if(rooms.size>=MAX_ROOMS)return json(res,503,{error:"Limite de salas atingido"});
  const cap=Math.max(2,Math.min(MAX_PLAYERS,Number(b.capacity)||MAX_PLAYERS)),rid=id();
  const r={id:rid,title:String(b.title||"Sala CLOX").slice(0,40),gameId:String(b.gameId||"demo").slice(0,64),capacity:cap,createdAt:new Date().toISOString(),players:new Set()};
  rooms.set(rid,r);return json(res,201,{room:pub(r),websocketPath:"/ws?room="+rid})}
 return json(res,404,{error:"Rota não encontrada"});
});
const wss=new WebSocketServer({noServer:true,maxPayload:8192,perMessageDeflate:false});
server.on("upgrade",(req,s,h)=>{const u=new URL(req.url,"http://"+(req.headers.host||"localhost"));if(u.pathname!=="/ws")return s.destroy();wss.handleUpgrade(req,s,h,ws=>wss.emit("connection",ws,req))});
wss.on("connection",(ws,req)=>{const u=new URL(req.url,"http://"+(req.headers.host||"localhost")),rid=(u.searchParams.get("room")||"").toUpperCase(),name=(u.searchParams.get("name")||"Jogador").slice(0,20),r=rooms.get(rid);
 if(!r)return ws.close(1008,"Sala inexistente");if(r.players.size>=r.capacity)return ws.close(1008,"Sala cheia");
 const pid=id();r.players.add(pid);clients.set(ws,{room:rid,pid,name});
 ws.send(JSON.stringify({type:"welcome",room:pub(r),player:{id:pid,name}}));broadcast(r,{type:"player_joined",player:{id:pid,name},players:r.players.size},ws);
 ws.on("message",raw=>{let m;try{m=JSON.parse(raw.toString())}catch{return}if(!m||!["chat","player_state","game_event"].includes(m.type))return;broadcast(r,{type:m.type,from:pid,data:m.data??null,sentAt:Date.now()},ws)});
 ws.on("close",()=>{const c=clients.get(ws);if(!c)return;clients.delete(ws);const rr=rooms.get(c.room);if(rr){rr.players.delete(c.pid);broadcast(rr,{type:"player_left",playerId:c.pid,players:rr.players.size});if(!rr.players.size)rooms.delete(rr.id)}})
});
server.listen(PORT,HOST,()=>console.log("CLOX Core 0.2.0 em http://"+HOST+":"+PORT));
