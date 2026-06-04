import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";
const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#06b6d4";
const ABI = [
  { name:"deposit", type:"function", stateMutability:"payable", inputs:[], outputs:[] },
  { name:"borrow", type:"function", stateMutability:"nonpayable", inputs:[{name:"amount",type:"uint256"},{name:"duration",type:"uint256"}], outputs:[] },
  { name:"repay", type:"function", stateMutability:"payable", inputs:[{name:"id",type:"uint256"}], outputs:[] },
  { name:"getMyLoans", type:"function", stateMutability:"view", inputs:[], outputs:[{type:"uint256[]"}] },
  { name:"loans", type:"function", stateMutability:"view", inputs:[{name:"id",type:"uint256"}], outputs:[{type:"address"},{type:"uint256"},{type:"uint256"},{type:"uint256"},{type:"bool"}] },
  { name:"totalLoans", type:"function", stateMutability:"view", inputs:[], outputs:[{type:"uint256"}] },
  { name:"feeRate", type:"function", stateMutability:"view", inputs:[], outputs:[{type:"uint256"}] },
] as const;
const s: Record<string, React.CSSProperties> = {
  page:{minHeight:"100vh",background:"#080b14",color:"#e2e8f0",fontFamily:"Inter,sans-serif",padding:"24px"},
  header:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:32},
  title:{fontSize:24,fontWeight:700,color:ACCENT},
  tabs:{display:"flex",gap:8,marginBottom:24},
  tab:(a:boolean)=>({padding:"8px 20px",borderRadius:8,border:"none",cursor:"pointer",background:a?ACCENT:"#1e2533",color:a?"#000":"#94a3b8",fontWeight:600}),
  card:{background:"#111827",borderRadius:12,padding:20,marginBottom:16,border:"1px solid #1e2533"},
  label:{display:"block",fontSize:13,color:"#94a3b8",marginBottom:6},
  input:{width:"100%",background:"#1e2533",border:"1px solid #374151",borderRadius:8,padding:"10px 14px",color:"#e2e8f0",fontSize:14,boxSizing:"border-box" as const,marginBottom:14},
  btn:{background:ACCENT,color:"#000",border:"none",borderRadius:8,padding:"10px 20px",fontWeight:700,cursor:"pointer",fontSize:14},
};
function LoanCard({id}:{id:bigint}){
  const {data}=useReadContract({address:ADDR,abi:ABI,functionName:"loans",args:[id]});
  const {writeContract,data:hash,isPending}=useWriteContract();
  const {isLoading}=useWaitForTransactionReceipt({hash});
  if(!data)return null;
  const [,principal,fee,,repaid]=data as [string,bigint,bigint,bigint,boolean];
  const total=principal+fee;
  return(<div style={s.card}>
    <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
      <span style={{fontWeight:700}}>💰 Loan #{id.toString()}</span>
      <span style={{fontSize:11,padding:"2px 8px",borderRadius:12,background:repaid?"#1e2533":ACCENT+"22",color:repaid?"#64748b":ACCENT}}>{repaid?"Repaid":"Active"}</span>
    </div>
    <div style={{fontSize:13,marginBottom:8}}>Principal: <span style={{color:ACCENT,fontWeight:700}}>{formatEther(principal)} ETH</span> + Fee: {formatEther(fee)} ETH</div>
    {!repaid&&<button style={{...s.btn,fontSize:12,padding:"6px 14px",opacity:isPending||isLoading?.6:1}} disabled={isPending||isLoading}
      onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"repay",args:[id],value:total})}>
      {isPending||isLoading?"Repaying...":"Repay {formatEther(total)} ETH"}
    </button>}
  </div>);
}
export default function App(){
  const {isConnected}=useAccount();
  const [tab,setTab]=useState<"pool"|"loans"|"borrow">("pool");
  const [amount,setAmount]=useState("0.01");
  const [days,setDays]=useState("7");
  const [deposit,setDeposit]=useState("0.1");
  const {data:myLoans}=useReadContract({address:ADDR,abi:ABI,functionName:"getMyLoans"});
  const {data:total}=useReadContract({address:ADDR,abi:ABI,functionName:"totalLoans"});
  const {writeContract,data:hash,isPending}=useWriteContract();
  const {isLoading}=useWaitForTransactionReceipt({hash});
  return(<div style={s.page}>
    <div style={s.header}><div><div style={s.title}>💰 StelLend</div><div style={{fontSize:13,color:"#64748b"}}>ETH lending protocol • {total?.toString()??0} loans</div></div><ConnectButton/></div>
    {!isConnected?<div style={{textAlign:"center",padding:60,color:"#64748b"}}>Connect wallet to lend or borrow</div>:(
    <><div style={s.tabs}>
      <button style={s.tab(tab==="pool")} onClick={()=>setTab("pool")}>Deposit</button>
      <button style={s.tab(tab==="loans")} onClick={()=>setTab("loans")}>My Loans</button>
      <button style={s.tab(tab==="borrow")} onClick={()=>setTab("borrow")}>Borrow</button>
    </div>
    {tab==="pool"&&<div style={s.card}>
      <div style={{fontWeight:700,marginBottom:16}}>Deposit to Pool</div>
      <label style={s.label}>Amount (ETH)</label><input type="number" style={s.input} value={deposit} onChange={e=>setDeposit(e.target.value)} step="0.01"/>
      <button style={{...s.btn,opacity:isPending||isLoading?.6:1}} disabled={isPending||isLoading} onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"deposit",value:parseEther(deposit||"0")})}>
        {isPending||isLoading?"Depositing...":"Deposit 💰"}
      </button>
    </div>}
    {tab==="loans"&&<div>{(myLoans as bigint[])?.length?(myLoans as bigint[]).map(id=><LoanCard key={id.toString()} id={id}/>):<div style={{color:"#64748b",padding:20}}>No active loans</div>}</div>}
    {tab==="borrow"&&<div style={s.card}>
      <div style={{fontWeight:700,marginBottom:16}}>Borrow ETH</div>
      <label style={s.label}>Amount (ETH)</label><input type="number" style={s.input} value={amount} onChange={e=>setAmount(e.target.value)} step="0.001"/>
      <label style={s.label}>Duration (days)</label><input type="number" style={s.input} value={days} onChange={e=>setDays(e.target.value)} min="1"/>
      <button style={{...s.btn,opacity:isPending||isLoading?.6:1}} disabled={isPending||isLoading} onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"borrow",args:[parseEther(amount||"0"),BigInt(Number(days)*86400)]})}>
        {isPending||isLoading?"Borrowing...":"Borrow 💰"}
      </button>
    </div>}
    </>)}
  </div>);
}