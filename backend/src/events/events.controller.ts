
import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { EventsService } from './events.service';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  // Public: list upcoming events
  @Get()
  findAll() {
    return this.eventsService.findAll();
  }

  // Public: search events
  @Get('search')
  search(
    @Query('name') name?: string,
    @Query('venue') venue?: string,
    @Query('category') category?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('minPrice') minPrice?: string,
    @Query('maxPrice') maxPrice?: string,
  ) {
    return this.eventsService.search({
      name,
      venue,
      category,
      startDate,
      endDate,
      minPrice,
      maxPrice,
    });
  }

  // Public: view one event
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.eventsService.findOne(id);
  }

  // Admin: create event
  @Post()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('ADMIN')
  create(
    @Body()
    body: {
      eventCode: string;
      title: string;
      description: string;
      location: string;
      category: string;
      date: Date;
      price: number;
      totalSeats: number;
    },
  ) {
    return this.eventsService.create(body);
  }

  // Admin: update event
  @Put(':id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('ADMIN')
  update(
    @Param('id') id: string,
    @Body()
    body: {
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
    return this.eventsService.update(id, body);
  }

  // Backward-compatible PATCH route
  @Patch(':id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('ADMIN')
  updatePatch(
    @Param('id') id: string,
    @Body()
    body: {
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
    return this.eventsService.update(id, body);
  }

  // Admin: add seats
  @Post(':id/add-seats')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('ADMIN')
  addSeats(
    @Param('id') id: string,
    @Body() body: { seats: number },
  ) {
    return this.eventsService.addSeats(id, body.seats);
  }

  // Admin: delete event
  @Delete(':id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('ADMIN')
  remove(@Param('id') id: string) {
    return this.eventsService.remove(id);
  }
}
