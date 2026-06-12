/**
 * Response after menu extraction
 */
export class MenuExtractionResponseDto {
  restaurantId: string;
  extractedMenuItems: ExtractedMenuItem[];
  categories: any[];
  rawExtraction: any;
}

export interface ExtractedMenuItem {
  categoryName: string;
  itemName: string;
  price?: number;
  description?: string;
  image?: string;
}