import { prisma } from "../db";
import { PUBLISH_BLOCKED_WITHOUT_LICENSE } from "./types";

export { PUBLISH_BLOCKED_WITHOUT_LICENSE };

export function kitchenCanPublishFromLicenseCount(
  licenseUploadCount: number,
): boolean {
  return licenseUploadCount > 0;
}

/**
 * Issue 04 will call this before publishing a paid broadcast.
 * A kitchen with no license upload cannot publish.
 */
export async function kitchenCanPublishPaidBroadcast(
  kitchenId: string,
): Promise<boolean> {
  const licenseUploadCount = await prisma.licenseUpload.count({
    where: { kitchenId },
  });

  return kitchenCanPublishFromLicenseCount(licenseUploadCount);
}
