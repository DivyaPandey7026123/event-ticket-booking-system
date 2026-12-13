

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type EventDocument = HydratedDocument<Event>;

export enum EventCategory {
  CONCERT = 'concert',
  CONFERENCE = 'conference',
  SPORTS = 'sports',
  THEATRE = 'theatre',
  OTHER = 'other',
}

@Schema({ timestamps: true })
export class Event {
  @Prop({ required: true, unique: true, trim: true, sparse: true })
  eventCode: string;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true, trim: true })
  description: string;

  @Prop({ required: true, trim: true })
  location: string;

  @Prop({
    required: true,
    enum: EventCategory,
    default: EventCategory.OTHER,
  })
  category: EventCategory;

  @Prop({ required: true })
  date: Date;

  @Prop({ required: true, min: 0 })
  price: number;

  @Prop({ required: true, min: 1 })
  totalSeats: number;

  @Prop({ required: true, min: 0 })
  availableSeats: number;
}

export const EventSchema = SchemaFactory.createForClass(Event);
