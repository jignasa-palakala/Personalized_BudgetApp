# Sample SMS Messages for Testing

## Bank SMS Examples (Copy and paste these into SMS Import)

### SMS 1: UPI Credit
Received ₹5,000 from Dad. UPI Ref: 1234567890

### SMS 2: UPI Debit
₹250.00 debited from A/c XX1234 for UPI txn to zomato@ybl. UPI Ref: 9876543210

### SMS 3: Card Transaction
Rs.1,200.00 spent on your card ending 4567 at AMAZON IN on 25-12-2025. Avl bal Rs.45,678.90

### SMS 4: ATM Withdrawal
ATM withdrawal of ₹3,000 from ATM ID 123456 on 26-12-2025 14:30. Available balance Rs.42,678.90

### SMS 5: Bank Credit
Acct XX7890 credited with INR 25,000.00 on 25-DEC-2025 14:30 by a/c transfer

### SMS 6: Net Banking
INR 500.00 debited from A/c No. XXXX1234 for online bill payment to ELECTRICITY BOARD on 27-12-2025

### SMS 7: Generic Debit
Paid Rs.150.00 to MERCHANT on 01/01/26. Avl bal Rs.42,528.90

### SMS 8: Salary Credit
You've received Rs.45,000.00 from COMPANY SALARY on 01/01/26

### SMS 9: Balance Update
Your account balance is updated to ₹50,000.00 as of 02-01-2026

### SMS 10: Refund
Refund of ₹800.00 processed for order #12345. Amount will be credited within 2-3 business days

---

# Sample CSV Data for Testing

## CSV Example 1: Bank Statement (Copy and paste into CSV Import)

date,amount,type,category,account,note
2025-12-25,1200.00,expense,shopping,card,Amazon purchase
2025-12-26,3000.00,expense,cash,atm,ATM withdrawal
2025-12-25,250.00,expense,food,upi,Zomato order
2025-12-25,5000.00,income,other,bank,Transfer from Dad
2025-12-27,500.00,expense,bills,netbanking,Electricity bill
2025-12-28,150.00,expense,shopping,bank,Grocery store
2025-12-29,800.00,income,other,bank,Refund processed
2025-12-30,200.00,expense,transport,upi,Ola ride
2025-12-31,1000.00,expense,rent,bank,Monthly rent
2025-01-01,45000.00,income,salary,bank,Monthly salary

## CSV Example 2: Credit Card Statement (Copy and paste into CSV Import)

Transaction_Date,Amount,Transaction_Type,Description,Card_Number
2025-12-20,2500.50,DEBIT,Flipkart Shopping,****4567
2025-12-21,1200.00,DEBIT,Restaurant Bill,****4567
2025-12-22,350.75,DEBIT,Fuel Station,****4567
2025-12-23,50000.00,CREDIT,Salary Credit,****4567
2025-12-24,1800.00,DEBIT,Grocery Shopping,****4567
2025-12-25,750.00,DEBIT,Movie Tickets,****4567
2025-12-26,2200.00,DEBIT,Mobile Recharge,****4567
2025-12-27,950.00,DEBIT,Pharmacy,****4567
2025-12-28,3000.00,DEBIT,Insurance Premium,****4567
2025-12-29,450.00,DEBIT,Internet Bill,****4567

## CSV Example 3: Simple Format (Copy and paste into CSV Import)

Date,Amount,Category,Note
2025-12-25,1200,shopping,Amazon order
2025-12-26,3000,cash,ATM withdrawal
2025-12-27,500,bills,Electricity bill
2025-12-28,150,shopping,Groceries
2025-12-29,800,other,Refund received
2025-12-30,200,transport,Uber ride
2025-12-31,1000,rent,House rent
2025-01-01,45000,salary,Monthly salary

## CSV Example 4: Different Column Names (Copy and paste into CSV Import)

transaction_date,value,type,classification,memo,details
2025-12-25,1200.00,expense,shopping,Amazon purchase,Online shopping
2025-12-26,3000.00,expense,cash,ATM withdrawal,Cash withdrawal
2025-12-27,500.00,expense,bills,Electricity bill,Monthly bill
2025-12-28,150.00,expense,shopping,Grocery store,Weekly groceries
2025-12-29,800.00,income,other,Refund processed,Order refund
2025-12-30,200.00,expense,transport,Uber ride,Taxi service
2025-12-31,1000.00,expense,rent,House rent,Monthly rent
2025-01-01,45000.00,income,salary,Monthly salary,Salary credit

## CSV Example 5: Minimal Format (Copy and paste into CSV Import)

date,amount,note
2025-12-25,1200,Amazon purchase
2025-12-26,3000,ATM withdrawal
2025-12-27,500,Electricity bill
2025-12-28,150,Groceries
2025-12-29,800,Refund
2025-12-30,200,Uber ride
2025-12-31,1000,House rent
2025-01-01,45000,Salary

---

# Testing Instructions

## For SMS Import:
1. Go to Import page → Click "SMS Import"
2. Copy any of the SMS examples above
3. Paste them into the text area (one per line)
4. Click "Parse" to see the extracted transactions
5. Click "Import" to add them to your transactions

## For CSV Import:
1. Go to Import page → Click "CSV Import"
2. Copy any of the CSV examples above
3. Paste them into the text area
4. Click "Parse" to see the extracted transactions
5. Click "Import" to add them to your transactions

## What to Look For:
- ✅ Correct amount parsing (removes ₹, Rs., commas)
- ✅ Proper transaction type detection (income vs expense)
- ✅ Smart category assignment
- ✅ Account type detection (bank, upi, card, atm, etc.)
- ✅ Date parsing from various formats
- ✅ Note generation from SMS content

These samples cover various formats and edge cases to test the robustness of your import system!
