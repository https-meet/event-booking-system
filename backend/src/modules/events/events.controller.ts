import { Request, Response } from 'express';
import { getValidatedQuery } from '../../shared/middleware/validate';
import {
  AddSeatsBody,
  CreateEventBody,
  SearchEventsQuery,
  UpdateEventBody,
} from './events.schemas';
import { EventService } from './events.service';

/**
 * Thin HTTP controller translating Express event requests into EventService calls.
 */
export class EventsController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as CreateEventBody;
    const event = await this.eventService.createEvent(body);
    res.status(201).json({ event });
  };

  list = async (_req: Request, res: Response): Promise<void> => {
    const events = await this.eventService.listUpcoming();
    res.status(200).json({ events });
  };

  search = async (_req: Request, res: Response): Promise<void> => {
    const query = getValidatedQuery<SearchEventsQuery>(res);
    const events = await this.eventService.searchUpcoming(query);
    res.status(200).json({ events });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as UpdateEventBody;
    const event = await this.eventService.updateEvent(String(req.params.id), body);
    res.status(200).json({ event });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.eventService.deleteEvent(String(req.params.id));
    res.status(204).send();
  };

  addSeats = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as AddSeatsBody;
    const event = await this.eventService.addSeats(String(req.params.id), body.seats);
    res.status(200).json({ event });
  };
}
