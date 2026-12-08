import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, Types } from 'mongoose';

@Schema({
  timestamps: true,
})
export class Task {
  _id: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 200 })
  text: string;

  @Prop({ trim: true, maxlength: 2000 })
  description?: string;

  @Prop({ default: false })
  isCompleted: boolean;

  @Prop({
    type: SchemaTypes.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  userId: Types.ObjectId;

  createdAt: Date;
  updatedAt: Date;
}

export const TaskSchema = SchemaFactory.createForClass(Task);
