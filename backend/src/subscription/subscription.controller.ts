import { Controller, Get, UseGuards, Req, Post, Body } from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/auth.guard.js';
import { AuthGuard } from '../auth/auth.guard.js';
import { SubscriptionService } from './subscription.service.js';

@Controller('subscriptions')
export class SubscriptionController {
  constructor(private readonly subscriptionService: SubscriptionService) {}

  @Get('plans')
  getPlans() {
    return this.subscriptionService.getPlans();
  }

  @Get('me')
  @UseGuards(AuthGuard)
  getMySubscription(@Req() request: AuthenticatedRequest) {
    return this.subscriptionService.getAccountSubscription(request.user!.id);
  }

  @Post('checkout')
  @UseGuards(AuthGuard)
  createCheckout(
    @Body('planCode') planCode: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.subscriptionService.createCheckout(request.user!.id, planCode);
  }
}
