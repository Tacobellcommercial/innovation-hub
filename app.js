require("dotenv").config({ path: __dirname + '/.env' });

const express = require("express");
const bodyParser = require("body-parser");
const mongoose = require("mongoose");
const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const session = require("express-session");

app = express();

app.use(session({
  secret: process.env.SECRET,
  resave: false,
  saveUninitialized: false
}));

app.use(passport.authenticate("session"));

passport.serializeUser((user, done)=>{
  done(null, user.googleId);
})

passport.deserializeUser((id, done)=>{
  User.find({googleId: id}, (err, results)=>{
    done(err, results[0]);
  })
})


app.use(express.static("public"));
app.set("view engine", "ejs");
app.use(bodyParser.urlencoded({extended: true}));

mongoose.connect("mongodb+srv://tacobellcommercial:" + process.env.MONGO_PASSWORD + "@cluster0.6c9d500.mongodb.net/?retryWrites=true&w=majority")

const userSchema = new mongoose.Schema({
  name: String,
  lastName: String,
  googleId: String,
  blogs: [],
  likedPosts: []
});

const blogSchema = new mongoose.Schema({
  name: String,
  googleId: String,
  likes: Number,
  authorFirst: String,
  authorLast: String,
  content: String,
  cutDownContent: String
})

/*REMOVE*/ /*REMOVE*/ /*REMOVE*/ /*REMOVE*/
const contactSchema = new mongoose.Schema({
  name: String,
  content: String
})

const Contact = new mongoose.model("Contact", contactSchema);

const Blog = new mongoose.model("Blog", blogSchema);

const User = new mongoose.model("User", userSchema);
passport.use(new GoogleStrategy({
      clientID: process.env.CLIENT_ID,
      clientSecret: process.env.CLIENT_SECRET,
      callbackURL: "https://innovation-hub.onrender.com/auth/google/authorize",
      scope: ["profile", "email"],
      proxy: true
    }, (accessToken, refreshToken, profile, cb)=>{
      User.find({googleId: profile.id}, (err, results)=>{
        if (err){return cb(err)};
        if (results.length === 0){
          newUser = new User({
            name: profile.name.givenName,
            lastName: profile.name.familyName,
            googleId: profile.id
          });

          newUser.save((err)=>{
            if (err){return cb(err)};
            return cb(null, newUser);
          })
        }else{
          cb(null, results[0]);
        }
      })
    }
))

app.get("/", (req, res)=>{
  res.redirect("/home");
});

app.get("/home", (req, res)=>{

  Blog.find({}, (err, results)=>{

    results_copy = Array.from(results)
    top_five = results_copy.sort((a, b)=>{
      if (a.likes < b.likes){
        return -1;
      }
      if (a.likes > b.likes){
        return 1
      }
      return 0;
    }).slice(0,5).reverse();

    reversed_results = results.reverse();
    last_page = Math.floor(reversed_results.length/5)+1
    /*last_page = Math.floor(reserved_results.length/5)+1, remove 1 from mod%5==0*/

    if (reversed_results.length % 5 !== 0){
      amount = 0
      /*console.log(reversed_results.length);*/
      for (let i = 0; ((reversed_results.length+i)%5) !== 0; i++){
        amount+=1;
      }
      /*console.log(5-amount);*/
      res.render("home", {blogList: reversed_results.slice(0, 5-amount), last_page: last_page, top: top_five, title: "Hottest Posts"});
    }else{
      res.render("home", {blogList: reversed_results.slice(0, 5), last_page: last_page-1, top: top_five, title: "Hottest Posts"});
    }
  })

});

app.post("/home", (req, res)=>{

  Blog.find({}, (err, results)=>{

    results_copy = results
    top_five = results_copy.sort((a, b)=>{
      if (a.likes < b.likes){
        return -1;
      }
      if (a.likes > b.likes){
        return 1
      }
      return 0;
    }).slice(0,5);

    reversed_results = results.reverse();
    last_page = Math.ceil(reversed_results.length/5);
    console.log(last_page);
    if(last_page >= req.body.page_num){
      try{
        if (req.body.page_num == 1){
          res.redirect("/home");
        }else if(reversed_results.length % 5 != 0){
          console.log(req.body.page_num);
          amount = 0
          for (let i = 0; ((reversed_results.length+i)%5) !== 0; i++){
            amount+=1;
          }
          amount = 5-amount
          /*console.log(amount + ", " + (amount+(5*(req.body.page_num-1))))
          console.log(reversed_results.slice(amount, amount+( 5*(req.body.page_num-1) ) ))*/
          res.render("home", {blogList: reversed_results.slice(amount, amount+(5*(req.body.page_num-1))), last_page: last_page, top: [], title: ""});
        }else if(reversed_results.length%5==0){
          res.render("home", {blogList: reversed_results.slice(5*(req.body.page_num-1), req.body.page_num*5), last_page: last_page, top: [], title: ""});
        }
      }catch(err){
        console.log(err)
        res.render("errorLogin");
      }
    }else{
      res.render("errorLogin");
    }
  })
})

app.get("/write", (req, res)=>{
  if (req.isAuthenticated()){
    res.render("write");
  }else{
    res.redirect("/login");
  }
})


app.post("/write", (req, res)=>{
  blogObject = new Blog({
    name: req.body.title,
    googleId: req.user.googleId,
    likes: 0,
    authorFirst: req.user.name,
    authorLast: req.user.lastName,
    content: req.body.content,
    cutDownContent: req.body.content.slice(0, 90) + "..."
  });

  blogObject.save((err)=>{
    User.findOneAndUpdate({googleId: blogObject.googleId}, {$push:{blogs:blogObject}},(err, results)=>{
      if (err){return err};
      console.log("Saved blog in user profile");
      res.redirect("/home");
    });
  });
});


app.get("/posts/:topic", (req, res)=>{
  Blog.find({_id: req.params.topic}, (err, results)=>{
    if (err){res.render("errorLogin")};

    try{
      if (results.length === 0){
        console.log("error");
      }else{
        console.log("Success");
        if (req.isAuthenticated()){
          User.find({"googleId": req.user.googleId}, (err, results2)=>{
            likedStatus = true;
            console.log(results2);
            console.log("what");
            results2[0].likedPosts.forEach((element)=>{
              console.log(element);
              console.log(element._id);
              console.log(req.params.topic);
              if (String(element._id) == req.params.topic){
                likedStatus = false;
              }

            });
            if (likedStatus == false){
              res.render("post", {data: results[0], status: "likedToUnlike"})

            }else{
              res.render("post", {data: results[0], status:"unlikedToLike"})
            }

          });
        }else{
          res.render("post", {data: results[0], status: "unlikedToLike"})
        }
      }
    }catch{
      res.render("errorLogin");
    }
  });
});

app.post("/like", (req, res)=>{
  if (req.isAuthenticated()){
    console.log(" ")
    console.log(" ")
    console.log("GETTING AUTHENTICATED");
    if (req.body.status == "likedToUnlike"){
      console.log("Looks like it's getting deleted!");
      console.log("Here are the current liked blog posts:")
      console.log(" ")
      Blog.find({_id: req.body.blogObject}, (err, results)=>{
        User.findOneAndUpdate({googleId: req.user.googleId}, {$pull: {likedPosts: {_id:results[0]._id}}}, (err, results2)=>{
          console.log(results);
          if (err){return err};
          console.log(" ")
          console.log("REMOVED FROM LIKED POSTS");
        });
        Blog.findOneAndUpdate({_id: results[0]._id}, {likes: results[0].likes-1}, (err, results3)=>{
          if (err){return err};
          console.log("REMOVED ONE LIKE");
          res.redirect("/posts/" + String(req.body.blogObject));

        })
      });

    }else if (req.body.status == "unlikedToLike"){

      Blog.find({_id: req.body.blogObject}, (err, results)=>{
        if (err){return err};
        console.log("HELLO");

        User.findOneAndUpdate({googleId: req.user.googleId}, {$push: {likedPosts: results[0]}}, (err, results2)=>{
          if (err){return err};
        });
        console.log("hello");

        Blog.findOneAndUpdate({_id: results[0]._id}, {likes: results[0].likes+1}, (err, results3)=>{
          if (err){return err};
          console.log("ADDED ONE LIKE");
          res.redirect("/posts/" + String(req.body.blogObject));
        });

      })

    }
  }else{
    res.redirect("login");
  }
});

app.get("/users/:topic", (req, res)=>{
  User.find({googleId: req.params.topic}, (err, results)=>{
    if (err){res.render("errorLogin")};
    if (results.length === 0){
      res.render("errorLogin");
    }else{
      res.render("profile", {profile: results[0]});
    }
  });
})

app.get("/delete/:topic", (req, res)=>{
  if (req.isAuthenticated()){
    if ((req.user.googleId != process.env.ID) && (req.user.googleId != process.env.SECOND_ID)){
      req.user.blogs.forEach((element)=>{
        if (String(element._id) === req.params.topic){
          console.log("Deleting " + String(element._id))
          Blog.deleteOne({_id: req.params.topic}, (err, results)=>{
            if (err){res.render("errorLogin")};

            if (results){
              res.redirect("/login");
            }else{
              res.redirect("/login");
            }

          })

          User.updateOne({googleId: req.user.googleId}, {$pull:{blogs:{_id:element._id}}}, (err, results)=>{
            console.log("Deleting from user")
          });


          User.updateOne({googleId: req.user.googleId}, {$pull:{likedPosts:{_id:element._id}}}, (err, results)=>{
            console.log("Deleting from liked posts")
          });

        }
      })
    }else{
      Blog.deleteOne({_id: req.params.topic}, (err, result)=>{
        if (err){res.send(err)};
        res.redirect("/admin");
      })
    }
  }else{
    res.redirect("/login");
  }
});

/*REMOVE*/ /*REMOVE*/ /*REMOVE*/ /*REMOVE*/
app.get("/contact", (req, res)=>{
  res.render("contactImproved");
});

/*REMOVE*/ /*REMOVE*/ /*REMOVE*/ /*REMOVE*/
/*REMOVE*/ /*REMOVE*/ /*REMOVE*/ /*REMOVE*/
app.post("/contact", (req, res)=>{
  contactObject = new Contact({
    name: req.body.fullName,
    content: req.body.content
  })

  contactObject.save(err=>{
    if (err) return err;
    res.redirect("/home");
  })
})

/*REMOVE*/ /*REMOVE*/ /*REMOVE*/ /*REMOVE*/
app.get("/about", (req, res)=>{
  res.render("aboutImproved");
});


app.get("/login", (req, res)=>{
  if (req.isAuthenticated()){
    res.redirect("/account");
  }else{
    res.render("login");
  }
});

app.get("/account", (req, res)=>{
  if (req.isAuthenticated()){
    res.render("logout", {blogList: req.user.blogs});
  }else{
    res.redirect("/login")
  }
})

app.get("/logout", (req, res)=>{
  req.logout();
  res.redirect("/home");
})

app.get("/auth/google", passport.authenticate("google"));

app.get("/auth/google/authorize", passport.authenticate("google", {successRedirect:"/home", failureRedirect:"/error-login"}));

app.get("/error-login", (req, res)=>{
  res.render("errorLogin");
});


app.get("/admin", (req, res)=>{
  if (req.isAuthenticated()){
    if (req.user.googleId == process.env.ID){
      Blog.find({}, (err, results)=>{
        res.render("adminPage", {allBlogs: results})
      })
    }else if (req.user.googleId == process.env.SECOND_ID){
      Blog.find({}, (err, results)=>{
        res.render("adminPage", {allBlogs: results})
      })
    }else{
      res.redirect("/home");
    }
  }else{
    res.redirect("/home");
  }
})


app.listen(process.env.PORT || 3000, ()=>{
  console.log("Listening on port 3000");
});
