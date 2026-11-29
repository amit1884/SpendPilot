from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

Money = Annotated[float, Field(ge=0, le=100_000_000, allow_inf_nan=False)]
ChannelId = Annotated[str, Field(pattern=r"^[a-z][a-z0-9_]{0,31}$")]


class Schema(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class ChannelConfig(Schema):
    id: ChannelId
    name: str = Field(min_length=1, max_length=100)
    color: str = Field(pattern=r"^#[0-9a-fA-F]{6}$")
    currentSpend: Money
    vMax: Money
    gamma: float = Field(ge=1, le=100_000_000)
    alpha: float = Field(gt=0, le=5)
    decay: float = Field(ge=0, le=1)


class BrandDataset(Schema):
    id: ChannelId
    name: str = Field(min_length=1, max_length=100)
    category: str = Field(max_length=100)
    baseOrganicRevenue: Money
    channels: list[ChannelConfig] = Field(min_length=1, max_length=12)

    @model_validator(mode="after")
    def unique_channels(self):
        if len({channel.id for channel in self.channels}) != len(self.channels):
            raise ValueError("Channel IDs must be unique")
        return self


class ChatRequest(Schema):
    message: str = Field(min_length=1, max_length=2000, pattern=r"\S")
    brand: BrandDataset
    liveSpendMap: dict[ChannelId, Money]

    @model_validator(mode="after")
    def matching_channels(self):
        if self.liveSpendMap.keys() != {channel.id for channel in self.brand.channels}:
            raise ValueError("Spend must be supplied for each channel")
        return self


class AgentUIResponse(Schema):
    replyMarkdown: str
    activeWidgets: list[Literal["budget_reallocator", "saturation_curve", "lingering_impact"]]
    focusedChannelId: ChannelId | None = None
    proposedAllocation: dict[ChannelId, Money] | None = None
    scenarioLabel: str | None = None
