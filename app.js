if(process.env.NODE_ENV != "production"){
require('dotenv').config()
}
console.log(process.env.SECRET);

const express= require("express");
const app=express();
const mongoose=require("mongoose");
const path=require("path");
const methodOverride= require("method-override");
const ejsMate=require("ejs-mate")
const ExpressError=require("./utils/ExpressError.js");
const listingsRoute=require("./routes/listing.js");
const reviewsRoute=require("./routes/review.js");
const userRoute=require("./routes/user.js");
const session=require("express-session")
const flash=require("connect-flash");
const passport=require("passport");
const LocalStrategy=require("passport-local");
const User= require("./models/user.js");
const MongoStore = require('connect-mongo');


app.use(express.static(path.join(__dirname,"public")));
app.set("view engine","ejs");
app.set("views",path.join(__dirname,"views"));
app.use(express.urlencoded({extened:true}));
app.use(methodOverride("_method"));
app.engine("ejs",ejsMate);

// mongoose.set("strictQuery,false");

const dburl = process.env.ATLASDB_URL;

main().then(()=>{
    console.log("connected to DB")
}).catch(err => console.log(err));

async function main() {
  await mongoose.connect(dburl);
}

const store = MongoStore.create({
  mongoUrl:dburl,
  crypto:{
    secret:process.env.SECRET,
  },
  touchAfter:24* 3600,
})
store.on("error",()=>{
  console.log("EROOR IN MONGO SESSION STORE",err)
});

const sessionOptions={
  store,
  secret:process.env.SECRET,
  resave:false,
  saveUninitialized:true,
  cookie:{
expires: Date.now() + 7 * 24 * 60 * 60 * 1000,
maxAge : 7 * 24 * 60 * 60 * 1000,
httpOnly: true,
  },
};

// app.get("/home",(req,res)=>{
//     res.send("this is home page");
// });



app.use(session(sessionOptions));
app.use(flash());

app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());



app.use((req,res,next)=>{
  res.locals.success=req.flash("success");
   res.locals.error=req.flash("error");
   res.locals.currUser = req.user
  next();
})

let  port="8080";
app.listen(port,()=>{
    console.log(`port is started ${port}`);

});

app.use("/listings",listingsRoute);
app.use("/listings/:id/reviews",reviewsRoute);
app.use("/",userRoute);


//  for wrong page
app.all("*",(req,res,next)=>{
  next(new ExpressError(404,"Page not Found!"))
});

app.use((err,req,res,next)=>{
  let {statusCode=500, message="Something went Wrong!"}=err;
  res.render("listings/error.ejs",{message})
  // res.status(statusCode).send(message);
});





