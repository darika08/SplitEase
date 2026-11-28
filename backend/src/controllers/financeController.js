const { getDatabase, saveDatabase } = require('../config/database');

function groupAccess(db, groupId, userId) {
  const s = db.prepare('SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?');
  s.bind([groupId, userId]); const ok = s.step(); s.free(); return ok;
}
function getExpenses(req,res) {
  try {
    const db=getDatabase(), groupId=Number(req.params.groupId);
    if (!groupAccess(db,groupId,req.user.id)) return res.status(403).json({success:false,message:'You are not a member of this group.'});
    const s=db.prepare(`SELECT e.id,e.group_id,e.paid_by,e.title,e.amount,e.expense_date,u.name AS paid_by_name FROM expenses e JOIN users u ON u.id=e.paid_by WHERE e.group_id=? ORDER BY e.id DESC`);
    s.bind([groupId]); const expenses=[];
    while(s.step()){ const e=s.getAsObject(); const p=db.prepare('SELECT es.user_id,es.amount,u.name,u.email FROM expense_splits es JOIN users u ON u.id=es.user_id WHERE es.expense_id=?'); p.bind([e.id]); e.splits=[]; while(p.step()) e.splits.push(p.getAsObject()); p.free(); expenses.push(e); } s.free();
    res.json({success:true,expenses});
  } catch(e){console.error(e);res.status(500).json({success:false,message:'Could not load expenses.'});}
}
function addExpense(req,res){
  try{
    const db=getDatabase(), groupId=Number(req.params.groupId), userId=req.user.id;
    const title=String(req.body.title||'').trim(), amount=Number(req.body.amount), splitIds=Array.isArray(req.body.splitWith)?req.body.splitWith.map(Number):[];
    if(!groupAccess(db,groupId,userId)) return res.status(403).json({success:false,message:'You are not a member of this group.'});
    if(!title || !Number.isFinite(amount) || amount<=0) return res.status(400).json({success:false,message:'Enter a title and a valid amount.'});
    const members=db.prepare('SELECT user_id FROM group_members WHERE group_id=?'); members.bind([groupId]); const allowed=[]; while(members.step()) allowed.push(Number(members.getAsObject().user_id)); members.free();
    const participants=[...new Set([userId,...splitIds])].filter(id=>allowed.includes(id));
    if(participants.length===0) return res.status(400).json({success:false,message:'Choose at least one group member.'});
    db.run('INSERT INTO expenses(group_id,paid_by,title,amount) VALUES(?,?,?,?)',[groupId,userId,title,amount]);
    const id=db.exec('SELECT last_insert_rowid() AS id')[0].values[0][0], each=Math.round((amount/participants.length)*100)/100;
    let allocated=0; participants.forEach((uid,i)=>{const share=i===participants.length-1?Math.round((amount-allocated)*100)/100:each; allocated+=share; db.run('INSERT INTO expense_splits(expense_id,user_id,amount) VALUES(?,?,?)',[id,uid,share]);});
    saveDatabase(); res.status(201).json({success:true,message:'Expense added.',id});
  }catch(e){console.error(e);res.status(500).json({success:false,message:'Could not add expense.'});}
}
function deleteExpense(req,res){
  try{const db=getDatabase(), id=Number(req.params.expenseId); const q=db.prepare('SELECT group_id,paid_by FROM expenses WHERE id=?');q.bind([id]);if(!q.step()){q.free();return res.status(404).json({success:false,message:'Expense not found.'});}const e=q.getAsObject();q.free();if(!groupAccess(db,e.group_id,req.user.id)||Number(e.paid_by)!==Number(req.user.id))return res.status(403).json({success:false,message:'Only the person who added this expense can delete it.'});db.run('DELETE FROM expense_splits WHERE expense_id=?',[id]);db.run('DELETE FROM expenses WHERE id=?',[id]);saveDatabase();res.json({success:true,message:'Expense deleted.'});}catch(e){console.error(e);res.status(500).json({success:false,message:'Could not delete expense.'});}
}
function getBalances(req,res){
 try{
  const db=getDatabase(),gid=Number(req.params.groupId);
  if(!groupAccess(db,gid,req.user.id)) return res.status(403).json({success:false,message:'Not a group member.'});
  const m=db.prepare('SELECT u.id,u.name,u.email FROM group_members gm JOIN users u ON u.id=gm.user_id WHERE gm.group_id=?');
  m.bind([gid]); const people=[]; while(m.step()) people.push(m.getAsObject()); m.free();
  const paid={},owed={}; people.forEach(p=>{paid[p.id]=0;owed[p.id]=0;});
  const p=db.prepare('SELECT paid_by,SUM(amount) AS total FROM expenses WHERE group_id=? GROUP BY paid_by'); p.bind([gid]); while(p.step()){const x=p.getAsObject();paid[x.paid_by]=Number(x.total)||0;} p.free();
  const o=db.prepare('SELECT es.user_id,SUM(es.amount) AS total FROM expense_splits es JOIN expenses e ON e.id=es.expense_id WHERE e.group_id=? GROUP BY es.user_id'); o.bind([gid]); while(o.step()){const x=o.getAsObject();owed[x.user_id]=Number(x.total)||0;} o.free();
  const settled={}; people.forEach(x=>settled[x.id]=0);
  const st=db.prepare('SELECT paid_by,paid_to,amount FROM settlements WHERE group_id=?'); st.bind([gid]);
  while(st.step()){const x=st.getAsObject(); settled[x.paid_by]=(settled[x.paid_by]||0)+Number(x.amount); settled[x.paid_to]=(settled[x.paid_to]||0)-Number(x.amount);} st.free();
  const balances=people.map(x=>({id:x.id,name:x.name,paid:Math.round(paid[x.id]*100)/100,share:Math.round(owed[x.id]*100)/100,net:Math.round((paid[x.id]-owed[x.id]+settled[x.id])*100)/100}));
  res.json({success:true,balances});
 }catch(e){console.error(e);res.status(500).json({success:false,message:'Could not calculate balances.'});}
}
function getSettlements(req,res){try{const db=getDatabase(),gid=Number(req.params.groupId);if(!groupAccess(db,gid,req.user.id))return res.status(403).json({success:false,message:'Not a group member.'});const s=db.prepare(`SELECT st.*,a.name AS payer_name,b.name AS receiver_name FROM settlements st JOIN users a ON a.id=st.paid_by JOIN users b ON b.id=st.paid_to WHERE st.group_id=? ORDER BY st.id DESC`);s.bind([gid]);const rows=[];while(s.step())rows.push(s.getAsObject());s.free();res.json({success:true,settlements:rows});}catch(e){console.error(e);res.status(500).json({success:false,message:'Could not load settlements.'});}}
function addSettlement(req,res){try{const db=getDatabase(),gid=Number(req.params.groupId),from=Number(req.body.paidTo),amount=Number(req.body.amount),me=Number(req.user.id);if(!groupAccess(db,gid,me)||!groupAccess(db,gid,from))return res.status(403).json({success:false,message:'Both people must belong to this group.'});if(from===me||!Number.isFinite(amount)||amount<=0)return res.status(400).json({success:false,message:'Enter a valid payment and recipient.'});db.run('INSERT INTO settlements(group_id,paid_by,paid_to,amount) VALUES(?,?,?,?)',[gid,me,from,amount]);saveDatabase();res.status(201).json({success:true,message:'Settlement recorded.'});}catch(e){console.error(e);res.status(500).json({success:false,message:'Could not record settlement.'});}}
module.exports={getExpenses,addExpense,deleteExpense,getBalances,getSettlements,addSettlement};
