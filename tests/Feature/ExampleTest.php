<?php

namespace Tests\Feature;

use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ExampleTest extends TestCase
{
    public function test_home_page_leads_guests_to_login(): void
    {
        $this->followingRedirects()
            ->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('auth/login'));
    }
}
