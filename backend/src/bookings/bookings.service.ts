
import {
  Injectable,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Booking, BookingDocument } from './booking.schema';
import { EventsService } from '../events/events.service';

@Injectable()
export class BookingsService {
  constructor(
    @InjectModel(Booking.name)
    private bookingModel: Model<BookingDocument>,
    private eventsService: EventsService,
  ) {}

  async create(userId: string, eventId: string, seats: number) {
    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid user ID');
    }

    if (!Types.ObjectId.isValid(eventId)) {
      throw new BadRequestException('Invalid event ID');
    }

    if (!Number.isInteger(seats) || seats < 1) {
      throw new BadRequestException(
        'Tickets must be a positive whole number',
      );
    }

    const event = await this.eventsService.findOne(eventId);

    if (new Date(event.date) <= new Date()) {
      throw new BadRequestException(
        'Past events cannot be booked',
      );
    }

    const reserved = await this.eventsService.reserveSeats(
      eventId,
      seats,
    );

    if (!reserved) {
      throw new BadRequestException('Not enough seats available');
    }

    try {
      return await this.bookingModel.create({
        userId: new Types.ObjectId(userId),
        eventId: new Types.ObjectId(eventId),
        seats,
        totalPrice: event.price * seats,
        status: 'CONFIRMED',
      });
    } catch (error) {
      await this.eventsService.restoreSeats(eventId, seats);
      throw error;
    }
  }

  async findByUser(userId: string) {
    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid user ID');
    }

    return this.bookingModel
      .find({ userId: new Types.ObjectId(userId) })
      .populate('eventId')
      .sort({ createdAt: -1 })
      .exec();
  }

  async cancelBooking(userId: string, bookingId: string) {
    if (
      !Types.ObjectId.isValid(userId) ||
      !Types.ObjectId.isValid(bookingId)
    ) {
      throw new BadRequestException('Invalid ID');
    }

    const existingBooking = await this.bookingModel.findOne({
      _id: bookingId,
      userId: new Types.ObjectId(userId),
      status: 'CONFIRMED',
    });

    if (!existingBooking) {
      throw new BadRequestException(
        'Booking not found or already cancelled',
      );
    }

    const event = await this.eventsService.findOne(
      existingBooking.eventId.toString(),
    );

    if (new Date(event.date) <= new Date()) {
      throw new BadRequestException(
        'Bookings cannot be cancelled after the event starts',
      );
    }

    const booking = await this.bookingModel.findOneAndUpdate(
      {
        _id: bookingId,
        userId: new Types.ObjectId(userId),
        status: 'CONFIRMED',
      },
      { $set: { status: 'CANCELLED' } },
      { new: true },
    );

    if (!booking) {
      throw new BadRequestException(
        'Booking not found or already cancelled',
      );
    }

    await this.eventsService.restoreSeats(
      booking.eventId.toString(),
      booking.seats,
    );

    return {
      message: 'Booking cancelled successfully',
      booking,
    };
  }
}
