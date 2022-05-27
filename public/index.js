checkbox = document.querySelectorAll("input")[0];
anchorTag = document.querySelectorAll(".google-link")[0];
checkbox.addEventListener("change", ()=>{
  if (checkbox.checked === true){
    anchorTag.classList.remove("hidden");
  }else{
    anchorTag.classList.add("hidden");
  }
});
