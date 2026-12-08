import { getStore } from "@netlify/blobs";
import crypto from "node:crypto";

const store = getStore("warung-madura-data");
const ADMIN_KEY = process.env.ADMIN_KEY || "";
const WA_ADMIN = "6285124697634";
const FEE = 2000;

const json = (data, status=200) => new Response(JSON.stringify(data), {
  status, headers: {"content-type":"application/json; charset=utf-8",
  "cache-control":"no-store", "access-control-allow-origin":"*"}
});
const read = async key => await store.get(key, {type:"json"});
const write = async (key, value) => store.setJSON(key, value);
const hash = s => crypto.createHash("sha256").update(s).digest("hex");
const day = () => new Date().toISOString().slice(0,10);
const questions = [
 ["Planet terbesar di tata surya adalah?",["Bumi","Jupiter","Mars","Venus"],1,"Sains"],
 ["Sinonim kata 'cermat' adalah?",["Ceroboh","Teliti","Lambat","Bising"],1,"Bahasa"],
 ["Ibu kota Jepang adalah?",["Seoul","Beijing","Tokyo","Bangkok"],2,"Geografi"],
 ["Hasil dari 12 × 8 adalah?",["86","92","96","108"],2,"Matematika"],
 ["Hewan yang mengalami metamorfosis dari ulat adalah?",["Kupu-kupu","Kucing","Kuda","Ikan"],0,"Biologi"],
 ["Benua terbesar di dunia adalah?",["Afrika","Asia","Eropa","Australia"],1,"Geografi"],
 ["Alat untuk mengukur suhu disebut?",["Barometer","Termometer","Speedometer","Higrometer"],1,"Sains"],
 ["Hari Kemerdekaan Indonesia diperingati setiap tanggal?",["1 Juni","17 Agustus","10 November","28 Oktober"],1,"Sejarah"],
 ["Warna hasil campuran biru dan kuning adalah?",["Ungu","Hijau","Oranye","Merah"],1,"Pengetahuan umum"],
 ["Satuan dasar arus listrik adalah?",["Volt","Watt","Ampere","Ohm"],2,"Sains"],
 ["Samudra terluas di dunia adalah?",["Atlantik","Hindia","Arktik","Pasifik"],3,"Geografi"],
 ["Penulis novel Laskar Pelangi adalah?",["Andrea Hirata","Tere Liye","Dee Lestari","Pramoedya"],0,"Sastra"],
 ["Berapa sisi pada segi enam?",["Lima","Enam","Tujuh","Delapan"],1,"Matematika"],
 ["Organ tubuh yang memompa darah adalah?",["Paru-paru","Ginjal","Jantung","Hati"],2,"Biologi"],
 ["Bahasa resmi Brasil adalah?",["Spanyol","Portugis","Inggris","Prancis"],1,"Bahasa"]
];
const shuffle = a => [...a].sort(() => Math.random() - 0.5);
const quizForToday = async () => {
  let q = await read("quiz:"+day());
  if (!q) {
    q = {date:day(), items:shuffle(questions).slice(0,10).map((x,i)=>({id:i,question:x[0],options:x[1],answer:x[2],category:x[3]}))};
    await write("quiz:"+day(), q);
  }
  return q;
};
async function userFrom(req) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i,"");
  if (!token) return null;
  const session = await read("session:"+hash(token));
  if (!session || session.expires < Date.now()) return null;
  return await read("user:"+session.user);
}
export default async (req) => {
  if (req.method === "OPTIONS") return new Response("", {status:204});
  const url = new URL(req.url), action = url.searchParams.get("action");
  try {
    if (req.method === "POST" && action === "register") {
      const b = await req.json();
      if (!b.name || !b.username || !b.password || String(b.password).length < 8) return json({error:"Lengkapi data. Password minimal 8 karakter."},400);
      const username = String(b.username).trim().toLowerCase().replace(/[^a-z0-9_]/g,"");
      if (username.length < 4) return json({error:"Username minimal 4 karakter."},400);
      if (await read("username:"+username)) return json({error:"Username sudah digunakan."},409);
      const id = crypto.randomUUID(), user = {id,name:String(b.name).slice(0,80),username,password:hash(b.password),balance:0,createdAt:new Date().toISOString(),withdrawals:[],plays:[]};
      await write("user:"+id,user); await write("username:"+username,id);
      const token=crypto.randomBytes(32).toString("hex");
      await write("session:"+hash(token),{user:id,expires:Date.now()+30*86400000});
      return json({token,user:{name:user.name,username,balance:0}});
    }
    if (req.method === "POST" && action === "login") {
      const b=await req.json(), username=String(b.username||"").toLowerCase();
      const id=await read("username:"+username), user=id && await read("user:"+id);
      if (!user || user.password!==hash(String(b.password||""))) return json({error:"Username atau password salah."},401);
      const token=crypto.randomBytes(32).toString("hex");
      await write("session:"+hash(token),{user:id,expires:Date.now()+30*86400000});
      return json({token,user:{name:user.name,username:user.username,balance:user.balance}});
    }
    if (action === "quiz") {
      const q=await quizForToday();
      return json({date:q.date,questions:q.items.map(({answer,...x})=>x)});
    }
    if (req.method === "POST" && action === "submit") {
      const user=await userFrom(req); if(!user) return json({error:"Silakan login."},401);
      const q=await quizForToday(), b=await req.json();
      if(user.plays.includes(day())) return json({error:"Kuis hari ini sudah dikerjakan."},409);
      if(!Array.isArray(b.answers)||b.answers.length!==10) return json({error:"Jawaban harus lengkap 10 soal."},400);
      const correct=q.items.reduce((n,x,i)=>n+(Number(b.answers[i])===x.answer?1:0),0);
      const percent=correct*10;
      // Hadiah dibuat transparan dan dapat diubah admin melalui konfigurasi.
      const rewardTable=await read("reward-table") || {"0":0,"1":0,"2":0,"3":10000,"4":20000,"5":50000,"6":100000,"7":250000,"8":500000,"9":1000000,"10":10000000};
      const reward=Number(rewardTable[correct]||0);
      user.balance+=reward; user.plays.push(day());
      user.history=user.history||[]; user.history.unshift({date:day(),correct,percent,reward});
      await write("user:"+user.id,user);
      return json({correct,total:10,percent,reward,balance:user.balance});
    }
    if (action === "me") {
      const user=await userFrom(req); if(!user) return json({error:"Silakan login."},401);
      return json({name:user.name,username:user.username,balance:user.balance,history:user.history||[],withdrawals:user.withdrawals||[],playedToday:user.plays.includes(day())});
    }
    if (req.method==="POST" && action==="withdraw") {
      const user=await userFrom(req); if(!user) return json({error:"Silakan login."},401);
      const b=await req.json(), amount=Number(b.amount);
      if(!b.owner||!b.bank||!b.account||!Number.isFinite(amount)||amount<=0||amount>user.balance) return json({error:"Data rekening atau nominal tidak valid. Nominal harus lebih dari 0 dan tidak melebihi saldo."},400);
      const id=crypto.randomUUID(), item={id,amount,fee:FEE,feePayment:"menunggu bukti dan verifikasi admin",net:amount,owner:String(b.owner).slice(0,80),bank:String(b.bank).slice(0,50),account:String(b.account).slice(0,40),status:"menunggu konfirmasi WhatsApp",createdAt:new Date().toISOString()};
      user.balance-=amount; user.withdrawals=user.withdrawals||[]; user.withdrawals.unshift(item);
      await write("user:"+user.id,user); await write("withdraw:"+id,{...item,userId:user.id,username:user.username,name:user.name});
      const msg=`PERMINTAAN WITHDRAW WARUNG MADURA 24 JAM\nID: ${id}\nNama: ${user.name}\nUsername: ${user.username}\nPemilik rekening: ${item.owner}\nBank/E-wallet: ${item.bank}\nNomor rekening: ${item.account}\nNominal saldo: Rp${amount.toLocaleString("id-ID")}\nBiaya admin dipotong: Rp${FEE.toLocaleString("id-ID")}\nDana bersih diterima: Rp${item.net.toLocaleString("id-ID")}\nStatus: Menunggu verifikasi admin.`;
      return json({id,whatsapp:`https://wa.me/${WA_ADMIN}?text=${encodeURIComponent(msg)}`,message:"Permintaan tercatat. Bayar biaya admin Rp2.000 melalui QRIS, lalu konfirmasi dan kirim bukti ke WhatsApp admin."});
    }
    if (action==="admin") {
      if(!ADMIN_KEY || req.headers.get("x-admin-key")!==ADMIN_KEY) return json({error:"Akses admin ditolak."},403);
      if(req.method==="GET") {
        const id=url.searchParams.get("id");
        if(id){const w=await read("withdraw:"+id);return w?json(w):json({error:"Tidak ditemukan."},404);}
        return json({message:"Admin terautentikasi. Gunakan ID transaksi untuk melihat detail."});
      }
      if(req.method==="POST"){
        const b=await req.json(), w=await read("withdraw:"+b.id);
        if(!w)return json({error:"Transaksi tidak ditemukan."},404);
        w.status=b.status==="paid"?"dibayar":b.status==="rejected"?"ditolak":"diproses";
        w.updatedAt=new Date().toISOString(); await write("withdraw:"+b.id,w);
        const u=await read("user:"+w.userId);
        const item=u.withdrawals.find(x=>x.id===b.id); if(item)item.status=w.status;
        if(w.status==="ditolak"){u.balance+=w.amount;}
        await write("user:"+w.userId,u); await write("withdraw:"+b.id,w);
        return json({ok:true,status:w.status});
      }
    }
    return json({error:"Endpoint tidak ditemukan."},404);
  } catch(e) { return json({error:"Terjadi kesalahan server."},500); }
};
