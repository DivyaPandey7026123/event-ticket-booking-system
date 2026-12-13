
import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Req,
  Param,
  UseGuards,
} from '@nestjs/common';

import { BookingsService } from './bookings.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('bookings')
@UseGuards(AuthGuard('jwt'))
export class BookingsController {
  constructor(
    private readonly bookingsService: BookingsService,
  ) {}

  @Post()
  create(
    @Req() req: any,
    @Body() body: { eventId: string; seats: number },
  ) {
    return this.bookingsService.create(
      req.user.userId || req.user.sub,
      body.eventId,
      body.seats,
    );
  }

  @Get('my-bookings')
  findMyBookings(@Req() req: any) {
    return this.bookingsService.findByUser(
      req.user.userId || req.user.sub,
    );
  }

  @Patch(':id/cancel')
  cancelBooking(
    @Param('id') bookingId: string,
    @Req() req: any,
  ) {
    return this.bookingsService.cancelBooking(
      req.user.userId || req.user.sub,
      bookingId,
    );
  }
}
