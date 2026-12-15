export const ROAD_NOT_CONFIGURED_KEY = "lifeos.road-not-configured";

const YES = "yes";

export function roadWasNotConfigured(): boolean {
  try {
    return window.localStorage.getItem(ROAD_NOT_CONFIGURED_KEY) === YES;
  } catch {
    return false;
  }
}

export function rememberRoadConfigured(configured: boolean): void {
  try {
    if (configured) {
      window.localStorage.removeItem(ROAD_NOT_CONFIGURED_KEY);
    } else {
      window.localStorage.setItem(ROAD_NOT_CONFIGURED_KEY, YES);
    }
  } catch (error) {
    console.warn("The state of the road data could not be remembered", error);
  }
}
