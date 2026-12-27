import mongoose, {Schema} from "mongoose";

const subscriptionSchema = new Schema({
    subscriber : {
        type : Schema.Types.ObjectId, // one who IS subscribing
        ref : "User",


    },
    channel : {
        type : Schema.Types.ObjectId, // one to whom subscriber IS subscribing
        ref : "User",
    }

} , {timestamps :true})

export const Subscription = mongoose.model("Subscription" , subscriptionSchema)