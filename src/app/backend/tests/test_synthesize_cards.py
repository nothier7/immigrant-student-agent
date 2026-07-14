from datetime import datetime, timezone
from uuid import uuid4

from agent import SYSTEM_PROMPT
from bank.models import Resource
from server import ResourceCardOut
from serving.synthesize import SYNTH_SYSTEM, to_card


def test_to_card_includes_stable_resource_id() -> None:
    now = datetime.now(timezone.utc)
    resource = Resource(
        id=uuid4(),
        name="NYS DREAM Act",
        description="Apply for New York State financial aid.",
        url="https://www.hesc.ny.gov/applying-aid/nys-dream-act/",
        category="financial-aid",
        authority="HESC",
        tags=["financial-aid", "undocumented"],
        status="valid",
        last_verified_at=now,
        created_at=now,
        updated_at=now,
    )

    card = to_card(resource)

    assert card["id"] == str(resource.id)
    assert card["name"] == resource.name
    assert card["verified"] is True


def test_resource_card_allows_legacy_url_only_payloads() -> None:
    card = ResourceCardOut(
        name="Campus pantry",
        url="https://www.ccny.cuny.edu/bennys",
        category="food-support",
    )

    assert card.id is None


def test_answer_prompts_keep_resource_urls_out_of_chat_prose() -> None:
    instruction = "Do not include URLs or Markdown links"

    assert instruction in SYNTH_SYSTEM
    assert instruction in SYSTEM_PROMPT
