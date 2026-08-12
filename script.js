const API = "https://script.google.com/macros/s/AKfycbw9hNIm8GKCNLAKXvA8FgjjnLAjsxaDjV0hsu6rElXdnTA8fpdIYSH9L3CJEHUfO2WeUw/exec"; // MUST end with /exec

// FIXED JSONP CALL
function apiCall(params, callback){
  const cbName = 'cb_' + Date.now() + Math.random().toString(36).substr(2,5);
  params.callback = cbName; // Force callback param
  const script = document.createElement('script');
  window[cbName] = function(data){ callback(data); document.body.removeChild(script); delete window[cbName]; };
  script.src = API + "?" + new URLSearchParams(params).toString();
  script.onerror = () => alert("Error: Check API URL or Re-deploy as 'Anyone'");
  document.body.appendChild(script);
}

// MEMBER LOGIN
document.getElementById('loginForm').onsubmit = e=>{
  e.preventDefault();
  const coop = e.target.coop.value.toUpperCase();
  const pass = e.target.pass.value;
  apiCall({action:"login", coop, pass}, res=>{
    if(res.status=="success"){
      const d = res.data;
      document.getElementById('memberData').innerHTML = `
        <h3 style="color:var(--navy);margin-top:25px">Welcome, ${d[3]}</h3>
        <div class="table"><table>
        <tr><th>Timestamp</th><td>${d[0]}</td></tr><tr><th>Name</th><td>${d[3]}</td></tr>
        <tr><th>Cooperative Number</th><td>${d[1]}</td></tr><tr><th>Monthly Savings Amount</th><td>₦${d[4]}</td></tr>
        <tr><th>Loan Amount</th><td>₦${d[5]}</td></tr><tr><th>Loan Amount Paid</th><td>₦${d[6]}</td></tr>
        <tr><th>Loan Balance</th><td>₦${d[7]}</td></tr><tr><th>Loan Commodities</th><td>${d[8]}</td></tr>
        <tr><th>Commodities Paid</th><td>${d[9]}</td></tr><tr><th>Commodities Balance</th><td>${d[10]}</td></tr>
        <tr><th>Total Savings Amount</th><td>₦${d[11]}</td></tr></table></div>
        <button class="save-btn alt" style="margin-top:15px" onclick="openReset('MEMBER','${d[1]}')">Change Password</button>`;
    } else alert(res.msg);
  });
}

// ADMIN
function openAdmin(){ document.getElementById('adminModal').style.display='block'; document.getElementById('adminBody').innerHTML = `<h2>Admin Login</h2><input type="password" id="adminPass" placeholder="Password"><button class="save-btn" onclick="adminLogin()">SUBMIT</button>`; }
function adminLogin(){ apiCall({action:"adminLogin", pass:document.getElementById('adminPass').value}, res=>{ if(res.status=="success") adminMenu(); else alert("Wrong Password. Default: JARUMI2026") }); }
function adminMenu(){ document.getElementById('adminBody').innerHTML = `<h2>Admin Panel</h2><input id="searchCoop" placeholder="Enter JIC Number"><div class="btn-row"><button class="save-btn" onclick="adminUpdate()">UPDATE MEMBER</button><button class="save-btn alt" onclick="adminLoans()">LOAN APPLICATIONS</button><button class="save-btn alt" onclick="openReset('ADMIN')">RESET ADMIN PASS</button></div><div id="adminAction"></div>`; }
function adminUpdate(){ const coop = document.getElementById('searchCoop').value.toUpperCase(); apiCall({action:"getMember", coop}, res=>{ if(res.status!="success") return alert(res.msg); const d = res.data; document.getElementById('adminAction').innerHTML = `<h4>Editing: ${d[1]} - ${d[3]}</h4><form id="editForm"><input name="coop" value="${d[1]}" readonly><input name="pass" value="${d[2]}" placeholder="Password"><input name="name" value="${d[3]}" placeholder="Name"><input name="sav" value="${d[4]}" placeholder="Savings"><input name="loan" value="${d[5]}" placeholder="Loan Amount"><input name="paid" value="${d[6]}" placeholder="Loan Paid"><input name="bal" value="${d[7]}" placeholder="Loan Balance"><input name="com" value="${d[8]}" placeholder="Loan Commodities"><input name="comp" value="${d[9]}" placeholder="Commodities Paid"><input name="comb" value="${d[10]}" placeholder="Commodities Balance"><input name="total" value="${d[11]}" placeholder="Total Savings"><button class="save-btn">SAVE</button></form>`; document.getElementById('editForm').onsubmit = ev=>{ev.preventDefault(); apiCall({action:"updateMember",...Object.fromEntries(new FormData(ev.target))}, ()=>{alert("Saved! Member will see it on next login")});} }); }
function adminLoans(){ apiCall({action:"getAllLoans"}, res=>{ if(!res.data || res.data.length<2) return document.getElementById('adminAction').innerHTML="<p>No loan applications yet</p>"; let html="<h4>All Loan Applications</h4><div class='table'><table><tr><th>#</th><th>Date</th><th>Coop</th><th>Name</th><th>Type</th><th>Amount/Goods</th><th>Status</th><th>Action</th></tr>"; res.data.slice(1).forEach((r,i)=> html+=`<tr><td>${i+2}</td><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td><td>${r[6]}</td><td><button class="btn approve" onclick="setLoan(${i+2},'Approved')">Approve</button><button class="btn decline" onclick="setLoan(${i+2},'Declined')">Decline</button></td></tr>`); document.getElementById('adminAction').innerHTML=html+"</table></div>"; }); }
function setLoan(row,status){ apiCall({action:"updateLoan",row,status}, ()=>{alert("Status Updated to: "+status); adminLoans();}); }

// LOAN
function openLoan(){ document.getElementById('loanModal').style.display='block'; document.getElementById('loanBody').innerHTML = `<h2>Loan Portal</h2><input id="coopLoanCheck" placeholder="Enter Cooperative Number JIC0001-JIC0100"><button class="save-btn" onclick="checkCoop()">SUBMIT</button><div id="loanOptions"></div>`; }
function checkCoop(){ const coop = document.getElementById('coopLoanCheck').value.toUpperCase(); if(!coop.startsWith("JIC")) return alert("Only JIC0001 - JIC0100 allowed"); document.getElementById('loanOptions').innerHTML = `<div class="btn-row"><button class="save-btn" onclick="showApply('${coop}')">APPLY</button><button class="save-btn alt" onclick="showExisting('${coop}')">EXISTING</button></div><div id="loanForm"></div>`; }
function showApply(coop){ document.getElementById('loanForm').innerHTML = `<form id="applyForm"><select name="type" required><option value="">Select Loan Type</option><option>Cash</option><option>Commodities</option></select><input name="coop" value="${coop}" readonly><input name="name" placeholder="Full Name" required><input name="amount" placeholder="Amount or Goods Description" required><input name="tenure" placeholder="Tenure in Months" required><div class="btn-row"><button class="save-btn">SUBMIT</button><button type="button" class="save-btn back" onclick="checkCoop()">BACK</button></div></form>`; document.getElementById('applyForm').onsubmit = e=>{e.preventDefault(); apiCall({action:"applyLoan",...Object.fromEntries(new FormData(e.target))}, ()=>{alert("Application Submitted Successfully"); checkCoop();}); } }
function showExisting(coop){ document.getElementById('loanForm').innerHTML = `<form id="existingForm"><input name="coop" value="${coop}" readonly><input name="pass" type="password" placeholder="Enter Password" required><div class="btn-row"><button class="save-btn">VIEW MY LOANS</button><button type="button" class="save-btn back" onclick="checkCoop()">BACK</button></div></form><div id="loanList"></div>`; document.getElementById('existingForm').onsubmit = e=>{e.preventDefault(); const fd=Object.fromEntries(new FormData(e.target)); apiCall({action:"login", coop:fd.coop, pass:fd.pass}, login=>{ if(login.status=="success"){ apiCall({action:"getLoans", coop:fd.coop}, res=>{ if(!res.data || res.data.length==0) document.getElementById('loanList').innerHTML="<p>No loan records found</p>"; else{ let html="<div class='table'><table><tr><th>Date</th><th>Type</th><th>Amount/Goods</th><th>Tenure</th><th>Status</th></tr>"; res.data.forEach(r=> html+=`<tr><td>${r[0]}</td><td>${r[3]}</td><td>${r[4]}</td><td>${r[5]}</td><td>${r[6]}</td></tr>`); document.getElementById('loanList').innerHTML=html+"</table></div>";} }); } else alert("Wrong Password"); }); } }

// RESET
function openReset(type, coop=""){ document.getElementById('resetModal').style.display='block'; document.getElementById('resetBody').innerHTML = `<h2>Reset ${type} Password</h2><form id="resetForm"><input name="coop" value="${type=='ADMIN'?'ADMIN':coop}" ${type=='ADMIN'?'readonly':''} required><input name="oldpass" type="password" placeholder="Old Password" ${type=='ADMIN'?'style="display:none"':''} required><input name="newpass" type="password" placeholder="New Password" required><button class="save-btn">RESET</button></form>`; document.getElementById('resetForm').onsubmit = e=>{e.preventDefault(); const fd=Object.fromEntries(new FormData(e.target)); if(type=="MEMBER"){ apiCall({action:"login", coop:fd.coop, pass:fd.oldpass}, res=>{ if(res.status=="success"){ apiCall({action:"changePassword",coop:fd.coop,newpass:fd.newpass}, ()=>{alert("Password Changed Successfully"); closeM('resetModal');}); } else alert("Old Password is Incorrect"); }); } else { apiCall({action:"changePassword",coop:"ADMIN",newpass:fd.newpass}, ()=>{alert("Admin Password Changed"); closeM('resetModal');}); } } }
function closeM(id){document.getElementById(id).style.display='none'}