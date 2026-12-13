/**
 * The base addresses a user can pick for an event: the profile's base address first, then every other
 * address their events already used, without duplicates.
 */
export function baseAddressOptions(profileBaseAddress: string | null, usedAddresses: string[]): string[] {
  const options = profileBaseAddress === null ? [] : [profileBaseAddress];
  for (const address of usedAddresses) if (!options.includes(address)) options.push(address);
  return options;
}

/** The base address an event is measured from: its own choice, or the profile's base address. */
export function effectiveBaseAddress(eventBaseAddress: string | undefined, profileBaseAddress: string | null): string | null {
  return eventBaseAddress ?? profileBaseAddress;
}
