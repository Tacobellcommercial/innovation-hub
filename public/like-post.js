button = document.querySelectorAll(".post-like-button")[0];


function postForm(status){
  var myForm = document.createElement("FORM");
  myForm.setAttribute("id", "TestForm");
  var myInput = document.createElement("INPUT");
  myInput.setAttribute("id", "MyInput");
  myInput.setAttribute("type", "text");
  myInput.setAttribute("value", status);
  myForm.method = "POST";
  myForm.action = "/like";

  document.body.appendChild(myForm);
  myForm.submit();


}

button.addEventListener("click", ()=>{
  console.log("Clicked like button");
  status = button.getAttribute("value");
  postForm(status);
});
