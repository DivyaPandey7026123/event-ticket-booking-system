
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Event, EventDocument } from './schemas/event.schema';

@Injectable()
export class EventsService {
  constructor(
    @InjectModel(Event.name)
    private readonly eventModel: Model<EventDocument>,
  ) {}

  private handleDatabaseError(error: any): never {
    if (error?.code === 11000) {
      throw new ConflictException('Event code already exists');
    }
    throw error;
  }

  async create(data: {
    eventCode: string;
    title: string;
    description: string;
    location: string;
    category: string;
    date: Date;
    price: number;
    totalSeats: number;
  }) {
    if (!data.eventCode?.trim()) {
      throw new BadRequestException('Event code is required');
    }

    if (!data.category?.trim()) {
      throw new BadRequestException('Category is required');
    }

    if (new Date(data.date) <= new Date()) {
      throw new BadRequestException('Event date must be in the future');
    }

    if (
      !Number.isInteger(data.totalSeats) ||
      data.totalSeats < 1 ||
      !Number.isFinite(data.price) ||
      data.price < 0
    ) {
      throw new BadRequestException('Invalid price or seat count');
    }

    try {
      const eventData = {
        ...data,
        eventCode: data.eventCode.trim().toUpperCase(),
        category: data.category.trim().toLowerCase(),
        availableSeats: data.totalSeats,
      };

      return await this.eventModel.create(eventData as any);
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  async findAll() {
    return this.eventModel
      .find({ date: { $gt: new Date() } })
      .sort({ date: 1 })
      .exec();
  }

  async search(filters: {
    name?: string;
    venue?: string;
    category?: string;
    startDate?: string;
    endDate?: string;
    minPrice?: string;
    maxPrice?: string;
  }) {
    const query: any = { date: { $gt: new Date() } };

    if (filters.name?.trim()) {
      query.title = { $regex: filters.name.trim(), $options: 'i' };
    }

    if (filters.venue?.trim()) {
      query.location = { $regex: filters.venue.trim(), $options: 'i' };
    }

    if (filters.category?.trim()) {
      query.category = filters.category.trim().toLowerCase();
    }

    if (filters.startDate) {
      const start = new Date(filters.startDate);
      if (Number.isNaN(start.getTime())) {
        throw new BadRequestException('Invalid start date');
      }
      query.date.$gte = start;
    }

    if (filters.endDate) {
      const end = new Date(filters.endDate);
      if (Number.isNaN(end.getTime())) {
        throw new BadRequestException('Invalid end date');
      }
      query.date.$lte = end;
    }

    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      query.price = {};

      if (filters.minPrice !== undefined) {
        const min = Number(filters.minPrice);
        if (!Number.isFinite(min) || min < 0) {
          throw new BadRequestException('Invalid minimum price');
        }
        query.price.$gte = min;
      }

      if (filters.maxPrice !== undefined) {
        const max = Number(filters.maxPrice);
        if (!Number.isFinite(max) || max < 0) {
          throw new BadRequestException('Invalid maximum price');
        }
        query.price.$lte = max;
      }

      if (
        query.price.$gte !== undefined &&
        query.price.$lte !== undefined &&
        query.price.$gte > query.price.$lte
      ) {
        throw new BadRequestException('Minimum price exceeds maximum price');
      }
    }

    return this.eventModel.find(query).sort({ date: 1 }).exec();
  }

  async findOne(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid event ID');
    }

    const event = await this.eventModel.findById(id).exec();

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    return event;
  }

  async update(
    id: string,
    data: {
      eventCode?: string;
      title?: string;
      description?: string;
      location?: string;
      category?: string;
      date?: Date;
      price?: number;
      totalSeats?: number;
    },
  ) {
    const event = await this.findOne(id);

    if (data.date !== undefined && new Date(data.date) <= new Date()) {
      throw new BadRequestException('Event date must be in the future');
    }

    if (
      data.price !== undefined &&
      (!Number.isFinite(data.price) || data.price < 0)
    ) {
      throw new BadRequestException('Invalid event price');
    }

    if (data.eventCode !== undefined) {
      if (!data.eventCode.trim()) {
        throw new BadRequestException('Event code is required');
      }
      event.set('eventCode', data.eventCode.trim().toUpperCase());
    }

    if (data.totalSeats !== undefined) {
      if (!Number.isInteger(data.totalSeats) || data.totalSeats < 1) {
        throw new BadRequestException('Invalid seat count');
      }

      const bookedSeats = event.totalSeats - event.availableSeats;

      if (data.totalSeats < bookedSeats) {
        throw new BadRequestException(
          'Total seats cannot be less than seats already booked',
        );
      }

      event.totalSeats = data.totalSeats;
      event.availableSeats = data.totalSeats - bookedSeats;
    }

    if (data.title !== undefined) event.title = data.title;
    if (data.description !== undefined) event.description = data.description;
    if (data.location !== undefined) event.location = data.location;

    if (data.category !== undefined) {
      if (!data.category.trim()) {
        throw new BadRequestException('Category is required');
      }
      event.set('category', data.category.trim().toLowerCase());
    }

    if (data.date !== undefined) event.date = new Date(data.date);
    if (data.price !== undefined) event.price = data.price;

    try {
      return await event.save();
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  async addSeats(id: string, seats: number) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid event ID');
    }

    if (!Number.isInteger(seats) || seats < 1) {
      throw new BadRequestException('Seats must be a positive whole number');
    }

    const event = await this.eventModel.findOneAndUpdate(
      { _id: id },
      {
        $inc: {
          totalSeats: seats,
          availableSeats: seats,
        },
      },
      { new: true, runValidators: true },
    );

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    return {
      message: 'Seats added successfully',
      event,
    };
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.eventModel.findByIdAndDelete(id).exec();

    return {
      message: 'Event deleted successfully',
      eventId: id,
    };
  }

  async reserveSeats(eventId: string, seats: number) {
    if (!Number.isInteger(seats) || seats < 1) {
      return false;
    }

    const result = await this.eventModel.updateOne(
      {
        _id: eventId,
        date: { $gt: new Date() },
        availableSeats: { $gte: seats },
      },
      {
        $inc: { availableSeats: -seats },
      },
    );

    return result.modifiedCount === 1;
  }

  async restoreSeats(eventId: string, seats: number) {
    await this.eventModel.updateOne(
      { _id: eventId },
      {
        $inc: { availableSeats: seats },
      },
    );
  }
}
