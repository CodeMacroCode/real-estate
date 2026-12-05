import { describe, expect, it } from "vitest";
import { formatPropertyListingPrice } from "@/lib/portalUtils";
import {
  extractPropertyFormState,
  inferPropertyCategory,
  resolveEffectivePropertyCategory,
} from "@/lib/propertyFormHelpers";
import { Property } from "@/models/Property";

describe("Property overall vs per sq. ft. pricing", () => {
  it("formats per_sqft Sale properties as rate per sq.ft without computing a final total", () => {
    expect(
      formatPropertyListingPrice({
        transactionType: "Sale",
        pricing: {
          pricingMode: "per_sqft",
          pricePerUnitArea: 100,
          price: undefined,
        },
      }),
    ).toBe("₹ 100 / sq.ft");
  });

  it("formats overall Sale properties and Rent properties normally", () => {
    expect(
      formatPropertyListingPrice({
        transactionType: "Sale",
        pricing: {
          pricingMode: "overall",
          price: 9500000,
        },
      }),
    ).toBe("₹ 95 L");

    expect(
      formatPropertyListingPrice({
        transactionType: "Rent",
        pricing: {
          pricingMode: "overall",
          monthlyRent: 25000,
        },
      }),
    ).toBe("₹ 25,000 / mo");
  });

  it("extracts pricingMode and pricePerUnitArea for Edit modal", () => {
    const state = extractPropertyFormState({
      title: "Plot 12",
      transactionType: "Sale",
      pricing: {
        pricingMode: "per_sqft",
        pricePerUnitArea: 100,
      },
      areaDetails: {
        carpetArea: 1250,
      },
    });

    expect(state.formData.pricingMode).toBe("per_sqft");
    expect(state.formData.pricePerUnitArea).toBe(100);
    expect(state.formData.carpetArea).toBe(1250);
  });

  it("defines pricingMode on Property schema", () => {
    expect(Property.schema.path("pricing.pricingMode")).toBeDefined();
  });

  it("infers Commercial/Land/Special Investment category from propertyType and corrects stale Residential", () => {
    expect(inferPropertyCategory("retail_shop")).toBe("Commercial");
    expect(inferPropertyCategory("retail_shop_showroom")).toBe("Commercial");
    expect(inferPropertyCategory("na_plot")).toBe("Land");
    expect(inferPropertyCategory("pre_leased_commercial")).toBe("Special Investment");
    expect(inferPropertyCategory("apartment")).toBe("Residential");

    expect(resolveEffectivePropertyCategory("retail_shop", "Residential")).toBe(
      "Commercial",
    );
    expect(resolveEffectivePropertyCategory("apartment", "Residential")).toBe(
      "Residential",
    );
  });
});
