import mongoose, {Document, Schema} from "mongoose";

export interface IChat extends Document {
    users: String[];
    latestMessage: {
        text: string;
        sender: string;
    }
    createdAt: Date;
    updatedAt: Date;
}

const ChatSchema: Schema<IChat> = new Schema(
    {
        users: [{type: String, required: true}],
        latestMessage: {
            text: {type: String},
            sender: {type: String}
        }
    },
    {
        timestamps: true
    }
);

export const ChatModel = mongoose.model<IChat>("Chat", ChatSchema);