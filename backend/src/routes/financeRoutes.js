const express=require('express');const router=express.Router();const auth=require('../middleware/authMiddleware');const c=require('../controllers/financeController');
router.get('/groups/:groupId/expenses',auth,c.getExpenses);
router.post('/groups/:groupId/expenses',auth,c.addExpense);
router.delete('/expenses/:expenseId',auth,c.deleteExpense);
router.get('/groups/:groupId/balances',auth,c.getBalances);
router.get('/groups/:groupId/settlements',auth,c.getSettlements);
router.post('/groups/:groupId/settlements',auth,c.addSettlement);
module.exports=router;
