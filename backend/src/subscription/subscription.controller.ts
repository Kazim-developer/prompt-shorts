import { Controller, Get, UseGuards, Req, Post, Body } from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/auth.guard.js';
import { AuthGuard } from '../auth/auth.guard.js';
import { SubscriptionService } from './subscription.service.js';

@Controller('subscription')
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

  @Post('cancel')
  @UseGuards(AuthGuard)
  cancelSubscription(@Req() request: AuthenticatedRequest) {
    return this.subscriptionService.cancelSubscription(request.user!.id);
  }

  @Post('upgrade')
  @UseGuards(AuthGuard)
  upgradeSubscription(@Req() request: AuthenticatedRequest) {
    return this.subscriptionService.upgradeSubscription(request.user!.id);
  }

  @Post('downgrade')
  @UseGuards(AuthGuard)
  downgradeSubscription(@Req() request: AuthenticatedRequest) {
    return this.subscriptionService.downgradeSubscription(request.user!.id);
  }

  @Post('undo-cancellation')
  @UseGuards(AuthGuard)
  undoCancellation(@Req() request: AuthenticatedRequest) {
    return this.subscriptionService.undoCancellation(request.user!.id);
  }
}
