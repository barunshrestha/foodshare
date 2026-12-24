export function isReadyOverdue(input: {
  fulfillment: string;
  readyForPickupAt: Date | null;
  scheduledPickupAt: Date | null;
  now?: Date;
}): boolean {
  if (input.fulfillment !== "delivery" || input.readyForPickupAt) {
    return false;
  }

  if (!input.scheduledPickupAt) {
    return false;
  }

  return input.scheduledPickupAt.getTime() <= (input.now ?? new Date()).getTime();
}
